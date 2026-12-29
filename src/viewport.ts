/**
 * DOM shell, pan/zoom viewport (`createSvgViewport`), notice banner, selection pill,
 * and floating hover tooltip for narrow fan wedges.
 */

import type { ThemeMode } from '@oaksjs/plugin';
import { createSvgViewport, type SvgViewportHandle } from '@oaksjs/plugin/helpers';
import { findNodeById, formatLifespan, formatPersonName, type DescendantNode } from './adapter.js';
import type { FanMessages } from './i18n.js';

/** Manages the fan chart canvas container, pan/zoom controls, empty state, notice banner, pill, and tooltip. */
export class FanViewport {
  readonly svgEl: SVGSVGElement;

  private readonly vp: SvgViewportHandle;
  private readonly hostEl: HTMLElement;
  private readonly fallbackContainer: HTMLDivElement | null;
  private readonly tooltipEl: HTMLDivElement;
  private readonly hideTooltipBound: () => void;
  private messages: FanMessages;

  constructor(messages: FanMessages, theme: ThemeMode = 'light') {
    this.messages = messages;

    const mountTarget = document.getElementById('app');
    if (!mountTarget) {
      this.fallbackContainer = document.createElement('div');
      this.fallbackContainer.className = 'dfc-root';
      document.body.append(this.fallbackContainer);
      this.hostEl = this.fallbackContainer;
    } else {
      this.fallbackContainer = null;
      this.hostEl = mountTarget;
    }

    this.vp = createSvgViewport({
      svgId: 'dfc-svg',
      svgRole: 'region',
      ariaLabel: messages.title,
      viewportClass: 'dfc-viewport',
      defaultToolbarLabels: {
        zoomOut: messages.zoomOut,
        zoomFit: messages.zoomFit,
        zoomIn: messages.zoomIn,
      },
      withNoticeBanner: true,
      minZoom: 0.05,
      maxZoom: 16,
      padding: 16,
      fitMode: 'contain',
      container: this.hostEl,
    });
    this.vp.setTheme(theme);
    this.vp.ensureMounted();

    const svg = this.vp.getSvg();
    if (!svg) {
      throw new Error('Failed to mount Descendant Fan Chart SVG viewport.');
    }
    svg.classList.add('dfc-svg');
    this.svgEl = svg;

    this.tooltipEl = document.createElement('div');
    this.tooltipEl.className = 'dfc-tooltip';
    this.tooltipEl.setAttribute('role', 'tooltip');
    this.tooltipEl.hidden = true;
    this.hostEl.append(this.tooltipEl);

    this.hideTooltipBound = () => this.hideTooltip();
    const viewportDiv = this.vp.getViewport();
    viewportDiv?.addEventListener('pointerdown', this.hideTooltipBound);
    viewportDiv?.addEventListener('wheel', this.hideTooltipBound, { passive: true });
    viewportDiv?.addEventListener('pointerleave', this.hideTooltipBound);
  }

  /** Applies light/dark theme tokens to the viewport document. */
  setTheme(theme: ThemeMode): void {
    this.vp.setTheme(theme);
  }

  /** Updates localized labels on the SVG landmark and zoom toolbar buttons. */
  setMessages(messages: FanMessages): void {
    this.messages = messages;
    this.vp.setAriaLabel(messages.title);
    this.vp.setToolbarLabels({
      zoomOut: messages.zoomOut,
      zoomFit: messages.zoomFit,
      zoomIn: messages.zoomIn,
    });
  }

  /** Resets the user-zoomed flag so the next chart render or resize auto-fits the viewport. */
  resetZoomFlag(): void {
    this.vp.resetZoomFlag();
  }

  /** Resets the dismissed notice state when loading a new root or surfacing fresh notices. */
  resetNoticeDismissed(): void {
    this.vp.resetNoticeDismissed();
  }

  /** Records the rendered SVG dimensions and optionally fits the chart inside the viewport. */
  setChartSize(size: { width: number; height: number }, shouldFit: boolean): void {
    this.vp.setChartSize([size.width, size.height]);
    this.vp.hideEmpty();
    if (shouldFit) {
      this.vp.fitToViewport({ animate: false });
    }
  }

  /** Clears the SVG and displays a centered status/empty message. */
  showEmpty(msg: string): void {
    this.hideTooltip();
    this.vp.setSelectionPill(null);
    this.vp.showEmpty(msg);
  }

  /** Displays the dismissible top-left partial/lazy dataset notice banner. */
  showNotice(msg: string): void {
    this.vp.setNotice(msg, this.messages.dismissNotice);
  }

  /** Hides the top-left notice banner. */
  hideNotice(): void {
    this.vp.setNotice(null);
  }

  /** Shows the hover tooltip for `node` near `(clientX, clientY)`, clamped inside the viewport. */
  showTooltip(node: DescendantNode, clientX: number, clientY: number, givenFirst: boolean): void {
    const name = formatPersonName(node, { givenFirst, fallback: this.messages.unnamed });
    const lifespan = formatLifespan(node);
    const metaParts = [this.messages.generationLabel(node.generation)];
    if (lifespan) metaParts.unshift(lifespan);
    if (node.descendantCount > 0) {
      metaParts.push(this.messages.descendantsCount(node.descendantCount, node.hasMoreDescendants));
    }

    const nameEl = document.createElement('div');
    nameEl.className = 'dfc-tooltip-name';
    nameEl.textContent = name;

    const metaEl = document.createElement('div');
    metaEl.className = 'dfc-tooltip-meta';
    metaEl.textContent = metaParts.join(' · ');

    this.tooltipEl.replaceChildren(nameEl, metaEl);

    if (node.isDuplicate || node.hasMoreDescendants) {
      const tagEl = document.createElement('div');
      tagEl.className = 'dfc-tooltip-tag';
      const tags: string[] = [];
      if (node.isDuplicate) tags.push(this.messages.duplicateTag);
      if (node.hasMoreDescendants && !node.isDuplicate) tags.push(this.messages.moreDescendantsTag);
      tagEl.textContent = tags.join(' · ');
      if (tagEl.textContent) this.tooltipEl.append(tagEl);
    }

    this.tooltipEl.hidden = false;

    const offset = 14;
    const rect = this.tooltipEl.getBoundingClientRect();
    const vw = window.innerWidth || 800;
    const vh = window.innerHeight || 600;
    let left = clientX + offset;
    let top = clientY + offset;
    if (left + rect.width > vw - 8) {
      left = Math.max(8, clientX - rect.width - offset);
    }
    if (top + rect.height > vh - 8) {
      top = Math.max(8, clientY - rect.height - offset);
    }
    this.tooltipEl.style.left = `${Math.round(left)}px`;
    this.tooltipEl.style.top = `${Math.round(top)}px`;
  }

  /** Hides the floating hover tooltip. */
  hideTooltip(): void {
    if (!this.tooltipEl.hidden) {
      this.tooltipEl.hidden = true;
    }
  }

  /** Updates the bottom-left selection pill with the selected person's name, generation, and re-root action. */
  updateSelectionPill(
    root: DescendantNode | null,
    selectedPersonId: string | null,
    currentRootId: string | null,
    givenFirst: boolean,
    onSetRoot: (personId: string) => void,
    outOfTreeLabel?: string,
  ): void {
    if (!selectedPersonId || !root || selectedPersonId === currentRootId) {
      this.vp.setSelectionPill(null);
      return;
    }

    const node = findNodeById(root, selectedPersonId);
    if (node) {
      const metaParts = [this.messages.generationLabel(node.generation)];
      if (node.descendantCount > 0) {
        metaParts.push(
          this.messages.descendantsCount(node.descendantCount, node.hasMoreDescendants),
        );
      }
      this.vp.setSelectionPill({
        label: formatPersonName(node, { givenFirst, fallback: this.messages.unnamed }),
        meta: metaParts.join(' · '),
        actionLabel: this.messages.setAsRoot,
        onAction: () => onSetRoot(node.id),
      });
      return;
    }

    this.vp.setSelectionPill({
      label: outOfTreeLabel || this.messages.selectedPersonFallback,
      actionLabel: this.messages.setAsRoot,
      onAction: () => onSetRoot(selectedPersonId),
    });
  }

  /** Disconnects observers, detaches viewport listeners, and removes DOM nodes on teardown. */
  destroy(): void {
    const viewportDiv = this.vp.getViewport();
    viewportDiv?.removeEventListener('pointerdown', this.hideTooltipBound);
    viewportDiv?.removeEventListener('wheel', this.hideTooltipBound);
    viewportDiv?.removeEventListener('pointerleave', this.hideTooltipBound);
    this.tooltipEl.remove();
    this.vp.destroy();
    this.fallbackContainer?.remove();
  }
}
