/**
 * Fast SVG renderer for the Descendant Fan Chart.
 *
 * Uses pure geometric text fitting (no DOM `getComputedTextLength` loops) and automatic sliver
 * culling so trees with 1,000+ descendants render smoothly without layout thrashing.
 */

import type { ThemeMode } from '@oaksjs/plugin';
import { arc as d3Arc } from 'd3-shape';
import {
  formatLifespan,
  formatPersonName,
  type DescendantNode,
  type DescendantTree,
} from './adapter.js';
import { createColorResolver, type ColorSchemeId } from './colors.js';
import type { FanMessages } from './i18n.js';
import {
  computePolarLayout,
  polarToCartesian,
  type FanAngleDeg,
  type PolarNode,
} from './layout.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const CHAR_WIDTH_FACTOR = 0.56;
const MIN_ARC_LEN_FOR_CURVED = 24;
const MIN_SPAN_FOR_CURVED = 0.045;
const MIN_ARC_LEN_FOR_RADIAL = 2.2;
let renderSeq = 0;

export interface FanRenderConfig {
  angleDeg: FanAngleDeg;
  rotationDeg: number;
  colorScheme: ColorSchemeId;
  showChildRing: boolean;
  highlightDuplicates: boolean;
  showDates: boolean;
  givenFirst: boolean;
  firstNameOnly: boolean;
  invertBottomText: boolean;
  showStats: boolean;
  theme: ThemeMode;
  selectedPersonId: string | null;
  messages: FanMessages;
  dimensions?: number;
  title?: string;
  backgroundColor?: string;
  interactive?: boolean;
}

export interface FanRenderCallbacks {
  onSelectPerson?: (node: DescendantNode) => void;
  onFocusPerson?: (node: DescendantNode) => void;
  onHoverPerson?: (node: DescendantNode, clientX: number, clientY: number) => void;
  onLeavePerson?: () => void;
}

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string | number | null | undefined>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined) {
        node.setAttribute(k, String(v));
      }
    }
  }
  return node;
}

/** Normalizes an angle in radians to `[0, 2π)`. */
function normalizeAngle(rad: number): number {
  const twoPi = Math.PI * 2;
  return ((rad % twoPi) + twoPi) % twoPi;
}

/** Truncates `text` with an ellipsis so its estimated pixel width fits within `maxWidth`. */
function truncateToWidth(text: string, fontSize: number, maxWidth: number): string {
  if (!text || fontSize <= 0 || maxWidth <= 0) return '';
  const maxChars = Math.floor(maxWidth / (fontSize * CHAR_WIDTH_FACTOR));
  if (maxChars <= 0) return '';
  if (text.length <= maxChars) return text;
  if (maxChars <= 2) return text.slice(0, maxChars);
  return `${text.slice(0, maxChars - 1).trimEnd()}…`;
}

/** Builds an SVG circular arc path from `startAngle` to `endAngle` at radius `r`. */
function describeArcPath(
  r: number,
  startAngle: number,
  endAngle: number,
  reverse: boolean,
): string {
  // Clamp full-circle arcs slightly below 2π so start and end points remain distinct.
  const span = Math.min(endAngle - startAngle, Math.PI * 2 - 0.0005);
  const a0 = startAngle;
  const a1 = startAngle + span;
  const largeArc = span > Math.PI ? 1 : 0;
  const from = polarToCartesian(r, reverse ? a1 : a0);
  const to = polarToCartesian(r, reverse ? a0 : a1);
  const sweep = reverse ? 0 : 1;
  return `M${from.x.toFixed(2)},${from.y.toFixed(2)}A${r.toFixed(2)},${r.toFixed(2)} 0 ${largeArc},${sweep} ${to.x.toFixed(2)},${to.y.toFixed(2)}`;
}

function buildAriaLabel(node: DescendantNode, messages: FanMessages, givenFirst: boolean): string {
  const name = formatPersonName(node, { givenFirst, fallback: messages.unnamed });
  const lifespan = formatLifespan(node);
  const parts = [name];
  if (lifespan) parts.push(lifespan);
  parts.push(messages.generationLabel(node.generation));
  if (node.descendantCount > 0) {
    parts.push(messages.descendantsCount(node.descendantCount, node.hasMoreDescendants));
  }
  if (node.isDuplicate) parts.push(messages.duplicateTag);
  return parts.join(', ');
}

function matchesFocusVisible(target: Element): boolean {
  try {
    return target.matches(':focus-visible');
  } catch {
    return true;
  }
}

/** Updates selection rings in place without rebuilding the SVG. */
export function updateFanSelection(
  svgElement: SVGSVGElement,
  selectedPersonId: string | null,
): void {
  const wedges = svgElement.querySelectorAll<SVGPathElement>('.dfc-wedge');
  const selectedPaths: string[] = [];

  for (const wedge of wedges) {
    const pid = wedge.getAttribute('data-person-id') || null;
    const isSelected = Boolean(selectedPersonId && pid === selectedPersonId);
    wedge.classList.toggle('is-selected', isSelected);
    if (wedge.getAttribute('role') === 'button') {
      wedge.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    }
    if (isSelected) {
      const d = wedge.getAttribute('d');
      if (d) selectedPaths.push(d);
    }
  }

  const overlay = svgElement.querySelector<SVGGElement>('.dfc-selection-overlay');
  if (!overlay) return;
  overlay.replaceChildren();

  for (const d of selectedPaths) {
    overlay.append(
      el('path', {
        class: 'dfc-selection-halo',
        d,
        fill: 'none',
        'stroke-width': 5,
        'stroke-linejoin': 'round',
        'vector-effect': 'non-scaling-stroke',
      }),
      el('path', {
        class: 'dfc-selection-ring',
        d,
        fill: 'none',
        'stroke-width': 2.2,
        'stroke-linejoin': 'round',
        'vector-effect': 'non-scaling-stroke',
      }),
    );
  }
}

/** Renders the descendant fan chart into `svgElement` and returns its `{ width, height }`. */
export function renderDescendantFan(
  svgElement: SVGSVGElement,
  tree: DescendantTree,
  config: FanRenderConfig,
  callbacks: FanRenderCallbacks = {},
): { width: number; height: number } {
  const dimensions = config.dimensions ?? 1000;
  const interactive = config.interactive !== false;
  const titleText = config.title?.trim() ?? '';
  const hasTitle = titleText.length > 0;

  const layout = computePolarLayout(tree, {
    angleDeg: config.angleDeg,
    rotationDeg: config.rotationDeg,
    dimensions,
    hasTitle,
  });

  const colors = createColorResolver(
    tree,
    config.colorScheme,
    config.theme,
    config.highlightDuplicates,
  );

  const arcGen = d3Arc<PolarNode>()
    .startAngle((d) => (d.depth === 0 ? 0 : d.x0))
    .endAngle((d) => (d.depth === 0 ? Math.PI * 2 : d.x1))
    .innerRadius((d) => d.y0)
    .outerRadius((d) => d.y1);

  const rimThickness = Math.max(1.8, Math.min(4.5, dimensions * 0.0038));
  const rimInnerArc = d3Arc<PolarNode>()
    .startAngle((d) => d.x0)
    .endAngle((d) => d.x1)
    .innerRadius((d) => Math.max(d.y0, d.y1 - rimThickness))
    .outerRadius((d) => d.y1);

  const rimOuterArc = d3Arc<PolarNode>()
    .startAngle((d) => d.x0)
    .endAngle((d) => d.x1)
    .innerRadius((d) => d.y1)
    .outerRadius((d) => d.y1 + rimThickness);

  svgElement.replaceChildren();
  svgElement.setAttribute('width', String(layout.width));
  svgElement.setAttribute('height', String(layout.height));
  svgElement.setAttribute('viewBox', `0 0 ${layout.width} ${layout.height}`);
  svgElement.setAttribute(
    'font-family',
    'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  );

  const seq = ++renderSeq;
  const defs = el('defs');
  svgElement.append(defs);

  if (config.backgroundColor) {
    svgElement.append(
      el('rect', {
        class: 'dfc-bg-rect',
        width: layout.width,
        height: layout.height,
        fill: config.backgroundColor,
      }),
    );
  }

  if (hasTitle) {
    const titleEl = el('text', {
      class: 'dfc-title',
      x: layout.width / 2,
      y: Math.round(layout.titleHeight * 0.7),
      'text-anchor': 'middle',
      'font-size': Math.round(dimensions * 0.028),
      'font-weight': 700,
      fill: colors.titleColor,
    });
    titleEl.textContent = titleText;
    svgElement.append(titleEl);
  }

  const rootGroup = el('g', {
    class: 'dfc-fan-group',
    transform: `translate(${layout.cx.toFixed(2)}, ${layout.cy.toFixed(2)})`,
  });

  const wedgesGroup = el('g', { class: 'dfc-wedges' });
  const rimsGroup = el('g', { class: 'dfc-child-rings', 'pointer-events': 'none' });
  const labelsGroup = el('g', { class: 'dfc-labels', 'pointer-events': 'none' });
  const selectionOverlay = el('g', { class: 'dfc-selection-overlay', 'pointer-events': 'none' });
  const focusOverlay = el('g', { class: 'dfc-focus-overlay', 'pointer-events': 'none' });

  const setFocusRing = (dAttr: string | null) => {
    focusOverlay.replaceChildren();
    if (!dAttr) return;
    focusOverlay.append(
      el('path', {
        class: 'dfc-focus-ring',
        d: dAttr,
        fill: 'none',
        'stroke-width': 2.5,
        'stroke-linejoin': 'round',
        'vector-effect': 'non-scaling-stroke',
      }),
    );
  };

  const strokeWidth = tree.totalNodes > 600 ? 0.45 : tree.totalNodes > 200 ? 0.7 : 1;
  const nameOpts = {
    givenFirst: config.givenFirst,
    firstNameOnly: config.firstNameOnly,
    fallback: config.messages.unnamed,
  };

  let arcPathIdx = 0;

  for (const node of layout.nodes) {
    const data = node.data;
    const pathD = arcGen(node) ?? '';
    const fill = colors.fillFor(data);
    const textFill = colors.textFor(fill);

    const wedge = el('path', {
      class: `dfc-wedge${data.isDuplicate ? ' is-duplicate' : ''}${node.depth === 0 ? ' is-root' : ''}`,
      d: pathD,
      fill,
      stroke: colors.strokeColor,
      'stroke-width': strokeWidth,
      'data-person-id': data.id,
      'data-node-key': data.key,
      'data-generation': data.generation,
      'data-duplicate': data.isDuplicate ? 'true' : null,
      tabindex: interactive ? 0 : null,
      role: interactive ? 'button' : null,
      'aria-label': buildAriaLabel(data, config.messages, config.givenFirst),
    });

    if (interactive) {
      wedge.addEventListener('click', (event) => {
        if (event.defaultPrevented) return;
        event.stopPropagation();
        callbacks.onSelectPerson?.(data);
      });
      wedge.addEventListener('dblclick', (event) => {
        event.stopPropagation();
        callbacks.onFocusPerson?.(data);
      });
      wedge.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          event.stopPropagation();
          callbacks.onFocusPerson?.(data);
        } else if (event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          callbacks.onSelectPerson?.(data);
        }
      });
      wedge.addEventListener('focus', () => {
        if (matchesFocusVisible(wedge)) {
          setFocusRing(pathD);
        }
        const rect = wedge.getBoundingClientRect();
        if (rect.width > 0 || rect.height > 0) {
          callbacks.onHoverPerson?.(data, rect.left + rect.width / 2, rect.top);
        }
      });
      wedge.addEventListener('blur', () => {
        setFocusRing(null);
        callbacks.onLeavePerson?.();
      });
      wedge.addEventListener('pointermove', (event) => {
        callbacks.onHoverPerson?.(data, event.clientX, event.clientY);
      });
      wedge.addEventListener('pointerleave', () => {
        callbacks.onLeavePerson?.();
      });
    }

    wedgesGroup.append(wedge);

    // Optional child / continuation indicator ring
    if (config.showChildRing && node.depth > 0 && (data.hasChildren || data.hasMoreDescendants)) {
      if (data.hasMoreDescendants && !data.isDuplicate) {
        rimsGroup.append(
          el('path', {
            class: 'dfc-more-ring',
            d: rimOuterArc(node) ?? '',
            fill: colors.moreRingColor,
          }),
        );
      } else if (data.children.length > 0 || (data.isDuplicate && data.hasMoreDescendants)) {
        rimsGroup.append(
          el('path', {
            class: 'dfc-child-ring',
            d: rimInnerArc(node) ?? '',
            fill: colors.childRingColor,
          }),
        );
      }
    }

    // Labels
    if (node.depth === 0) {
      renderRootLabel(labelsGroup, data, tree, node.y1, textFill, config, nameOpts);
    } else {
      const span = node.x1 - node.x0;
      const midR = (node.y0 + node.y1) / 2;
      const arcLen = midR * span;
      const radialLen =
        node.y1 - node.y0 - (config.showChildRing && data.children.length > 0 ? rimThickness : 0);

      if (
        arcLen >= radialLen * 0.85 &&
        arcLen >= MIN_ARC_LEN_FOR_CURVED &&
        span >= MIN_SPAN_FOR_CURVED
      ) {
        arcPathIdx += 1;
        renderCurvedLabel(
          defs,
          labelsGroup,
          `dfc-arc-${seq}-${arcPathIdx}`,
          node,
          midR,
          radialLen,
          arcLen,
          textFill,
          config,
          nameOpts,
        );
      } else if (arcLen >= MIN_ARC_LEN_FOR_RADIAL && radialLen >= 10) {
        renderRadialLabel(labelsGroup, node, midR, radialLen, arcLen, textFill, config, nameOpts);
      }
    }
  }

  rootGroup.append(wedgesGroup, rimsGroup, labelsGroup, selectionOverlay, focusOverlay);
  svgElement.append(rootGroup);

  if (config.selectedPersonId) {
    updateFanSelection(svgElement, config.selectedPersonId);
  }

  return { width: layout.width, height: layout.height };
}

function renderRootLabel(
  container: SVGGElement,
  node: DescendantNode,
  tree: DescendantTree,
  radius: number,
  textFill: string,
  config: FanRenderConfig,
  nameOpts: { givenFirst: boolean; firstNameOnly: boolean; fallback: string },
): void {
  const maxWidth = radius * 1.66;
  const given = nameOpts.firstNameOnly ? (node.given.split(/\s+/)[0] ?? '') : node.given;
  const surname = node.surname;
  const fullName = formatPersonName(node, nameOpts);

  const lines: Array<{ text: string; size: number; weight: number; opacity?: number }> = [];
  const baseFont = Math.max(9, Math.min(30, radius * 0.2));
  const subFont = Math.max(7.5, Math.min(18, radius * 0.125));

  if (given && surname && fullName.length * baseFont * CHAR_WIDTH_FACTOR > maxWidth) {
    const first = config.givenFirst ? given : surname;
    const second = config.givenFirst ? surname : given;
    lines.push({
      text: truncateToWidth(first, baseFont * 0.92, maxWidth * 0.94),
      size: baseFont * 0.92,
      weight: 600,
    });
    lines.push({
      text: truncateToWidth(second, baseFont * 0.92, maxWidth),
      size: baseFont * 0.92,
      weight: 700,
    });
  } else {
    lines.push({
      text: truncateToWidth(fullName, baseFont, maxWidth),
      size: baseFont,
      weight: 700,
    });
  }

  if (config.showDates) {
    const lifespan = formatLifespan(node);
    if (lifespan) {
      lines.push({
        text: truncateToWidth(lifespan, subFont, maxWidth * 0.9),
        size: subFont,
        weight: 400,
        opacity: 0.85,
      });
    }
  }

  if (config.showStats) {
    const countLabel = config.messages.descendantsCount(
      tree.uniqueDescendantCount,
      tree.hasMoreBeyondLimit,
    );
    lines.push({
      text: truncateToWidth(countLabel, subFont * 0.9, maxWidth * 0.85),
      size: subFont * 0.9,
      weight: 500,
      opacity: 0.72,
    });
  }

  const lineGap = 1.25;
  const totalHeight = lines.reduce((acc, l) => acc + l.size * lineGap, 0);
  let y = -totalHeight / 2;

  for (const line of lines) {
    if (!line.text) continue;
    y += line.size * lineGap * 0.5;
    const t = el('text', {
      x: 0,
      y: y.toFixed(2),
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      'font-size': line.size.toFixed(2),
      'font-weight': line.weight,
      fill: textFill,
      opacity: line.opacity,
    });
    t.textContent = line.text;
    container.append(t);
    y += line.size * lineGap * 0.5;
  }
}

function renderCurvedLabel(
  defs: SVGDefsElement,
  container: SVGGElement,
  pathIdBase: string,
  node: PolarNode,
  midR: number,
  radialLen: number,
  arcLen: number,
  textFill: string,
  config: FanRenderConfig,
  nameOpts: { givenFirst: boolean; firstNameOnly: boolean; fallback: string },
): void {
  const data = node.data;
  const midAngle = normalizeAngle((node.x0 + node.x1) / 2);
  const reverse = config.invertBottomText && midAngle > Math.PI / 2 && midAngle < (Math.PI * 3) / 2;

  const lifespan = config.showDates ? formatLifespan(data) : '';
  const showTwoLines = Boolean(lifespan) && radialLen >= 28;
  const nameSize = Math.max(6, Math.min(24, radialLen * (showTwoLines ? 0.24 : 0.32)));
  const dateSize = Math.max(5, Math.min(16, nameSize * 0.72));
  const usableArc = Math.max(0, arcLen - 10);

  const nameText = truncateToWidth(formatPersonName(data, nameOpts), nameSize, usableArc);
  if (!nameText) return;

  const lineOffset = Math.min(radialLen * 0.2, (nameSize + dateSize) * 0.42);
  const nameRadius = showTwoLines ? midR + (reverse ? -lineOffset : lineOffset) : midR;
  const namePathId = `${pathIdBase}-n`;
  defs.append(
    el('path', { id: namePathId, d: describeArcPath(nameRadius, node.x0, node.x1, reverse) }),
  );

  const textEl = el('text', {
    'font-size': nameSize.toFixed(2),
    'font-weight': 600,
    fill: textFill,
    'dominant-baseline': 'central',
  });
  const tp = el('textPath', {
    href: `#${namePathId}`,
    startOffset: '50%',
    'text-anchor': 'middle',
  });
  tp.textContent = nameText;
  textEl.append(tp);
  container.append(textEl);

  if (showTwoLines) {
    const dateRadius = midR + (reverse ? lineOffset : -lineOffset);
    const dateArc = Math.max(0, dateRadius * (node.x1 - node.x0) - 10);
    const dateText = truncateToWidth(lifespan, dateSize, dateArc);
    if (dateText) {
      const datePathId = `${pathIdBase}-d`;
      defs.append(
        el('path', { id: datePathId, d: describeArcPath(dateRadius, node.x0, node.x1, reverse) }),
      );
      const dt = el('text', {
        'font-size': dateSize.toFixed(2),
        'font-weight': 400,
        fill: textFill,
        opacity: 0.85,
        'dominant-baseline': 'central',
      });
      const dtp = el('textPath', {
        href: `#${datePathId}`,
        startOffset: '50%',
        'text-anchor': 'middle',
      });
      dtp.textContent = dateText;
      dt.append(dtp);
      container.append(dt);
    }
  }
}

function renderRadialLabel(
  container: SVGGElement,
  node: PolarNode,
  midR: number,
  radialLen: number,
  arcLen: number,
  textFill: string,
  config: FanRenderConfig,
  nameOpts: { givenFirst: boolean; firstNameOnly: boolean; fallback: string },
): void {
  const data = node.data;
  const midAngle = normalizeAngle((node.x0 + node.x1) / 2);
  const onLeft = midAngle >= Math.PI;
  const rotateDeg = (midAngle * 180) / Math.PI + (onLeft ? 90 : -90);
  const pos = polarToCartesian(midR, midAngle);

  const fontSize = Math.min(11, arcLen * 0.62, radialLen * 0.28);
  const usableWidth = Math.max(0, radialLen * 0.88 - 2);
  const label = truncateToWidth(formatPersonName(data, nameOpts), fontSize, usableWidth);
  if (!label) return;

  const t = el('text', {
    transform: `translate(${pos.x.toFixed(2)},${pos.y.toFixed(2)}) rotate(${rotateDeg.toFixed(2)})`,
    'text-anchor': 'middle',
    'dominant-baseline': 'central',
    'font-size': fontSize.toFixed(2),
    'font-weight': 500,
    fill: textFill,
  });
  t.textContent = label;
  container.append(t);
}
