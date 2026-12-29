/*!
 * Descendant Fan Chart — OAKS v1 Visualization Plugin
 * Inspired by Gramps's Descendant Fan Chart (https://gramps-project.org/)
 * Copyright (c) 2026 Przemek Więch
 * Licensed under the MIT License.
 */
/// <reference types="@oaksjs/plugin/assets" />

import {
  type ExportFormat,
  type ExportOptions,
  type ExportResult,
  type InitPayload,
  type OaksPluginCallbacks,
  type OaksPluginContext,
  type SettingsValues,
  type SimpleData,
  type ThemeMode,
} from '@oaksjs/plugin';
import {
  applyOaksTheme,
  autoMountPlugin,
  createRenderController,
  formatPersonDisplayName,
  injectStyle,
  isPartialSubgraph,
} from '@oaksjs/plugin/helpers';
import { buildDescendantTree, findNodeById, type DescendantTree } from './adapter.js';
import { exportFanChart } from './export.js';
import { getMessages, type FanMessages } from './i18n.js';
import { renderDescendantFan, updateFanSelection } from './renderer.js';
import { buildSettingsSchema, parseSettings, type PluginSettings } from './settings.js';
import stylesCss from './styles.css';
import { FanViewport } from './viewport.js';

type ViewState = 'idle' | 'loading' | 'ready' | 'no-root' | 'not-found' | 'error';

/** Coordinates OAKS lifecycle events, descendant queries, rendering, and exports for the fan chart. */
export class DescendantFanController {
  private readonly ctx: OaksPluginContext<'simple'>;
  private readonly renderCtrl = createRenderController();

  private viewport!: FanViewport;
  private styleEl: HTMLStyleElement | null = null;
  private settings: PluginSettings;
  private theme: ThemeMode;
  private locale: string;
  private messages: FanMessages;
  private currentRootId: string | null;
  private selectedPersonId: string | null;
  private lastData: SimpleData | null = null;
  private lastTree: DescendantTree | null = null;
  private readonly externalPersonNames = new Map<string, string>();
  private externalResolveSeq = 0;
  private viewState: ViewState = 'idle';
  private isPartialDataset = false;
  private destroyed = false;

  constructor(init: InitPayload, ctx: OaksPluginContext<'simple'>) {
    this.ctx = ctx;
    this.settings = parseSettings(init.settings);
    this.theme = init.theme === 'dark' ? 'dark' : 'light';
    this.locale = init.locale ?? 'en';
    this.messages = getMessages(this.locale);
    this.currentRootId = init.rootPersonId ?? null;
    this.selectedPersonId = init.selectedPersonId ?? null;
  }

  /** Injects styles, mounts the viewport shell, and loads the initial descendant chart. */
  async mount(): Promise<void> {
    applyOaksTheme(this.theme);
    this.styleEl = injectStyle(stylesCss, 'descendant-fan-chart-styles');
    this.viewport = new FanViewport(this.messages, this.theme);
    await this.loadData();
  }

  /** Changes the root person and reloads descendant data (skipping duplicate fetches). */
  async setRoot(personId: string | null): Promise<void> {
    if (personId === this.currentRootId && (this.lastTree || this.viewState === 'loading')) {
      return;
    }
    this.currentRootId = personId;
    this.viewport.resetZoomFlag();
    this.viewport.resetNoticeDismissed();
    this.viewport.hideTooltip();
    this.refreshSelectionPill();
    await this.loadData();
  }

  /** Updates the highlighted selection and selection pill in place without rebuilding the SVG. */
  setSelected(personId: string | null): void {
    this.selectedPersonId = personId;
    if (this.lastTree) {
      updateFanSelection(this.viewport.svgEl, this.selectedPersonId);
      this.refreshSelectionPill();
    }
  }

  /** Applies updated plugin settings, re-fetching only when generation depth changes. */
  async updateSettings(raw: SettingsValues): Promise<void> {
    const prev = this.settings;
    this.settings = parseSettings(raw);
    const geometryChanged =
      this.settings.maxGenerations !== prev.maxGenerations ||
      this.settings.angleDeg !== prev.angleDeg ||
      this.settings.rotationDeg !== prev.rotationDeg;

    if (geometryChanged) {
      this.viewport.resetZoomFlag();
    }
    this.viewport.hideTooltip();

    if (this.settings.maxGenerations !== prev.maxGenerations) {
      await this.loadData();
    } else if (this.lastData && this.currentRootId) {
      if (this.settings.yearsOnly !== prev.yearsOnly) {
        this.rebuildFromData(geometryChanged);
      } else {
        this.redrawSvg(geometryChanged);
      }
    }
  }

  /** Switches light/dark theme styling and redraws the current chart. */
  setTheme(theme: ThemeMode): void {
    this.theme = theme === 'dark' ? 'dark' : 'light';
    applyOaksTheme(this.theme);
    this.viewport.setTheme(this.theme);
    if (this.lastTree) {
      this.redrawSvg(false);
    }
  }

  /** Updates UI strings, active empty/error/notice states, and re-emits the localized settings schema. */
  setLocale(locale: string): void {
    this.locale = locale;
    this.messages = getMessages(locale);
    this.viewport.setMessages(this.messages);
    this.ctx.setSettingsSchema(buildSettingsSchema(locale));

    if (this.viewState === 'no-root') {
      this.viewport.showEmpty(this.messages.emptyNoRoot);
    } else if (this.viewState === 'loading') {
      this.viewport.showEmpty(this.messages.loading);
    } else if (this.viewState === 'not-found') {
      this.viewport.showEmpty(this.messages.emptyNotFound);
    } else if (this.viewState === 'error') {
      this.viewport.showEmpty(this.messages.loadError);
    } else if (this.lastData && this.currentRootId) {
      this.rebuildFromData(false);
    }

    if (this.isPartialDataset) {
      this.viewport.showNotice(this.messages.partialNotice);
    }
  }

  /** Exports the active fan chart in SVG, PNG, or printable HTML format. */
  async handleExport(format: ExportFormat, options?: ExportOptions): Promise<ExportResult> {
    if (!this.lastTree) {
      throw new Error('No fan chart available to export.');
    }
    return exportFanChart({
      tree: this.lastTree,
      rootPersonId: this.lastTree.root.id ?? this.currentRootId,
      settings: this.settings,
      theme: this.theme,
      locale: this.locale,
      messages: this.messages,
      format,
      options,
    });
  }

  /** Cancels in-flight queries, releases DOM observers/listeners, and removes injected styles. */
  destroy(): void {
    this.destroyed = true;
    this.renderCtrl.cancel();
    this.viewport?.destroy();
    this.styleEl?.remove();
    this.styleEl = null;
  }

  /** Queries descendant data for `currentRootId` with stale-render cancellation. */
  private async loadData(): Promise<void> {
    const { isCurrent, signal } = this.renderCtrl.begin();
    if (!this.currentRootId) {
      this.lastData = null;
      this.lastTree = null;
      this.isPartialDataset = false;
      this.viewState = 'no-root';
      this.viewport.hideNotice();
      this.viewport.showEmpty(this.messages.emptyNoRoot);
      return;
    }

    this.lastData = null;
    this.lastTree = null;
    this.isPartialDataset = false;
    this.viewport.hideNotice();
    this.viewState = 'loading';
    this.viewport.showEmpty(this.messages.loading);

    try {
      const res = await this.ctx.getDescendants(
        {
          personId: this.currentRootId,
          generations: Math.max(1, this.settings.maxGenerations - 1),
        },
        { signal },
      );
      if (!isCurrent() || this.destroyed) return;
      this.lastData = res.data;
      this.isPartialDataset = isPartialSubgraph(res, this.ctx.init.sourceInfo);
      if (this.isPartialDataset) {
        this.viewport.showNotice(this.messages.partialNotice);
      } else {
        this.viewport.hideNotice();
      }
      this.rebuildFromData(true);
    } catch {
      if (!isCurrent() || this.destroyed) return;
      this.lastData = null;
      this.lastTree = null;
      this.isPartialDataset = false;
      this.viewState = 'error';
      this.viewport.resetNoticeDismissed();
      this.viewport.hideNotice();
      this.viewport.showEmpty(this.messages.loadError);
    }
  }

  /** Rebuilds the descendant hierarchy from cached `SimpleData` and redraws the SVG. */
  private rebuildFromData(shouldFit: boolean): void {
    if (!this.lastData || !this.currentRootId) return;
    const tree = buildDescendantTree(this.lastData, this.currentRootId, {
      maxGenerations: this.settings.maxGenerations,
      yearsOnly: this.settings.yearsOnly,
      locale: this.locale,
    });
    if (!tree) {
      this.lastData = null;
      this.lastTree = null;
      this.isPartialDataset = false;
      this.viewState = 'not-found';
      this.viewport.hideNotice();
      this.viewport.showEmpty(this.messages.emptyNotFound);
      return;
    }
    this.lastTree = tree;
    this.viewState = 'ready';
    this.redrawSvg(shouldFit);
  }

  /** Renders the active descendant hierarchy into the viewport SVG and refreshes UI overlays. */
  private redrawSvg(shouldFit: boolean): void {
    if (!this.lastTree) return;
    const size = renderDescendantFan(
      this.viewport.svgEl,
      this.lastTree,
      {
        angleDeg: this.settings.angleDeg,
        rotationDeg: this.settings.rotationDeg,
        colorScheme: this.settings.colorScheme,
        showChildRing: this.settings.showChildRing,
        highlightDuplicates: this.settings.highlightDuplicates,
        showDates: this.settings.showDates,
        givenFirst: this.settings.givenFirst,
        firstNameOnly: this.settings.firstNameOnly,
        invertBottomText: this.settings.invertBottomText,
        showStats: this.settings.showStats,
        theme: this.theme,
        selectedPersonId: this.selectedPersonId,
        messages: this.messages,
        dimensions: 1000,
        interactive: true,
      },
      {
        onSelectPerson: (node) => {
          this.selectedPersonId = node.id;
          this.ctx.selectPerson(node.id);
          updateFanSelection(this.viewport.svgEl, this.selectedPersonId);
          this.refreshSelectionPill();
        },
        onFocusPerson: (node) => {
          if (node.id === this.currentRootId) return;
          this.focusPersonAsRoot(node.id);
        },
        onHoverPerson: (node, clientX, clientY) => {
          this.viewport.showTooltip(node, clientX, clientY, this.settings.givenFirst);
        },
        onLeavePerson: () => {
          this.viewport.hideTooltip();
        },
      },
    );
    this.viewport.setChartSize(size, shouldFit);
    this.refreshSelectionPill();
  }

  /** Resolves a display name for an out-of-tree selection from `lastData` or cached `getPeople` results. */
  private resolveOutOfTreeLabel(personId: string | null): string | undefined {
    if (!personId) return undefined;
    if (this.lastData) {
      const ind = this.lastData.individuals.find((p) => p.id === personId);
      if (ind) {
        return formatPersonDisplayName(ind, this.messages.unnamed);
      }
    }
    const cached = this.externalPersonNames.get(personId);
    if (cached !== undefined) {
      return cached || this.messages.unnamed;
    }
    return undefined;
  }

  /** Fetches the display name of an off-graph selected person via `getPeople` if not already known. */
  private maybeResolveExternalPerson(personId: string | null): void {
    if (!personId || personId === this.currentRootId || !this.lastTree) return;
    if (findNodeById(this.lastTree.root, personId)) return;
    if (this.lastData?.individuals.some((p) => p.id === personId)) return;
    if (this.externalPersonNames.has(personId)) return;
    if (typeof this.ctx.getPeople !== 'function') return;

    const seq = ++this.externalResolveSeq;
    void Promise.resolve(this.ctx.getPeople({ ids: [personId], depth: 0 }))
      .then((res) => {
        if (this.destroyed || seq !== this.externalResolveSeq || !res?.data) return;
        const ind = res.data.individuals.find((p) => p.id === personId);
        if (!ind) return;
        const resolved = formatPersonDisplayName(ind, '');
        this.externalPersonNames.set(personId, resolved);
        if (this.selectedPersonId === personId) {
          this.refreshSelectionPill();
        }
      })
      .catch(() => {
        // Keep localized fallback label when off-graph lookup fails or is unavailable.
      });
  }

  /** Syncs the selection pill with the current hierarchy and selection state. */
  private refreshSelectionPill(): void {
    const outOfTreeLabel = this.resolveOutOfTreeLabel(this.selectedPersonId);
    this.viewport.updateSelectionPill(
      this.lastTree?.root ?? null,
      this.selectedPersonId,
      this.currentRootId,
      this.settings.givenFirst,
      (personId) => this.focusPersonAsRoot(personId),
      outOfTreeLabel,
    );
    if (!outOfTreeLabel) {
      this.maybeResolveExternalPerson(this.selectedPersonId);
    }
  }

  /** Promotes `personId` to the active root person and notifies the host shell. */
  private focusPersonAsRoot(personId: string): void {
    this.currentRootId = personId;
    this.selectedPersonId = personId;
    this.viewport.resetZoomFlag();
    this.viewport.resetNoticeDismissed();
    this.viewport.hideTooltip();
    if (this.lastTree) {
      updateFanSelection(this.viewport.svgEl, this.selectedPersonId);
    }
    this.refreshSelectionPill();
    this.ctx.setRootPerson(personId);
    void this.loadData();
  }
}

/** Creates an isolated OAKS plugin callback set backed by a `DescendantFanController`. */
export function createDescendantFanPluginCallbacks(): OaksPluginCallbacks<'simple'> {
  let controller: DescendantFanController | null = null;

  return {
    async onInit(init, ctx) {
      controller = new DescendantFanController(init, ctx);
      void controller.mount();
      return {
        settingsSchema: buildSettingsSchema(init.locale),
        supportedExports: ['svg', 'png', 'print-html'],
      };
    },
    async onRootPersonChange(personId) {
      void controller?.setRoot(personId);
    },
    onSelectedPersonChange(personId) {
      controller?.setSelected(personId);
    },
    async onSettingsChange(settings) {
      void controller?.updateSettings(settings);
    },
    onThemeChange(theme) {
      controller?.setTheme(theme);
    },
    onLocaleChange(locale) {
      controller?.setLocale(locale);
    },
    async onExport(format, options) {
      if (!controller) throw new Error('Plugin not initialized');
      return controller.handleExport(format, options);
    },
    onDestroy() {
      controller?.destroy();
      controller = null;
    },
  };
}

autoMountPlugin<'simple'>(createDescendantFanPluginCallbacks);
