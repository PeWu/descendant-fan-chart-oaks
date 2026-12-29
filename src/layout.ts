/**
 * Polar layout engine using `d3-hierarchy` with leaf-weighted angular spans and tight viewBox bounds.
 */

import { hierarchy, partition, type HierarchyRectangularNode } from 'd3-hierarchy';
import type { DescendantNode, DescendantTree } from './adapter.js';

export type FanAngleDeg = 90 | 180 | 270 | 360;

export type PolarNode = HierarchyRectangularNode<DescendantNode>;

export interface PolarLayout {
  rootNode: PolarNode;
  nodes: PolarNode[];
  width: number;
  height: number;
  cx: number;
  cy: number;
  outerRadius: number;
  centerRadius: number;
  ringRadii: Array<{ inner: number; outer: number }>;
  titleHeight: number;
}

export interface LayoutOptions {
  angleDeg: FanAngleDeg;
  rotationDeg: number;
  /** Nominal diameter of the full 360° fan in SVG user units. */
  dimensions: number;
  hasTitle: boolean;
}

/** Converts a `d3-shape` arc angle (`0` = 12 o'clock, clockwise) to Cartesian coordinates. */
export function polarToCartesian(radius: number, angleRad: number): { x: number; y: number } {
  return {
    x: radius * Math.sin(angleRad),
    y: -radius * Math.cos(angleRad),
  };
}

/** Computes a tight bounding box around a circular sector `[startAngle, endAngle]` plus the root circle. */
function computeSectorBounds(
  startAngle: number,
  endAngle: number,
  outerRadius: number,
  centerRadius: number,
  isFullCircle: boolean,
): { minX: number; maxX: number; minY: number; maxY: number } {
  if (isFullCircle) {
    return {
      minX: -outerRadius,
      maxX: outerRadius,
      minY: -outerRadius,
      maxY: outerRadius,
    };
  }

  let minX = -centerRadius;
  let maxX = centerRadius;
  let minY = -centerRadius;
  let maxY = centerRadius;

  const include = (r: number, a: number) => {
    const { x, y } = polarToCartesian(r, a);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };

  include(outerRadius, startAngle);
  include(outerRadius, endAngle);

  // Check cardinal axes (multiples of π/2) strictly inside the sector.
  const firstStep = Math.ceil(startAngle / (Math.PI / 2));
  const lastStep = Math.floor(endAngle / (Math.PI / 2));
  for (let k = firstStep; k <= lastStep; k++) {
    include(outerRadius, k * (Math.PI / 2));
  }

  return { minX, maxX, minY, maxY };
}

/**
 * Computes radial and angular coordinates for every node in `tree`.
 *
 * Each leaf receives weight `1`, so branches with more descendants span proportionally wider arcs.
 * Empty outer rings are excluded automatically via `tree.maxDepth`.
 */
export function computePolarLayout(tree: DescendantTree, options: LayoutOptions): PolarLayout {
  const angleRad = (options.angleDeg * Math.PI) / 180;
  const rotationRad = (options.rotationDeg * Math.PI) / 180;
  const startAngle = rotationRad - angleRad / 2;
  const endAngle = startAngle + angleRad;

  const outerRadius = options.dimensions / 2;
  const maxDepth = tree.maxDepth;

  // Give the center circle slightly more weight for the root label + descendant count,
  // and give outer radial rings (depth >= 3) slightly more radial depth when there are many rings.
  const weights: number[] = [];
  for (let d = 0; d <= maxDepth; d++) {
    if (d === 0) weights.push(maxDepth === 0 ? 1 : 1.35);
    else if (d <= 2) weights.push(0.95);
    else weights.push(1.1);
  }
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  const unit = outerRadius / totalWeight;

  const ringRadii: Array<{ inner: number; outer: number }> = [];
  let cursor = 0;
  for (let d = 0; d <= maxDepth; d++) {
    const thickness = weights[d]! * unit;
    ringRadii.push({ inner: cursor, outer: cursor + thickness });
    cursor += thickness;
  }

  const rootHierarchy = hierarchy<DescendantNode>(tree.root, (d) =>
    d.children.length > 0 ? d.children : undefined,
  ).sum((d) => (d.children.length === 0 ? 1 : 0));

  const layoutFn = partition<DescendantNode>().size([angleRad, maxDepth + 1]);
  const rootNode = layoutFn(rootHierarchy);
  const nodes = rootNode.descendants();

  for (const node of nodes) {
    node.x0 += startAngle;
    node.x1 += startAngle;
    const ring = ringRadii[node.depth]!;
    node.y0 = ring.inner;
    node.y1 = ring.outer;
  }

  const centerRadius = ringRadii[0]!.outer;
  const bounds = computeSectorBounds(
    startAngle,
    endAngle,
    outerRadius,
    centerRadius,
    options.angleDeg === 360 || maxDepth === 0,
  );

  const padding = Math.max(18, options.dimensions * 0.025);
  const titleHeight = options.hasTitle ? Math.round(options.dimensions * 0.055) : 0;
  const width = Math.ceil(bounds.maxX - bounds.minX + padding * 2);
  const height = Math.ceil(bounds.maxY - bounds.minY + padding * 2 + titleHeight);
  const cx = -bounds.minX + padding;
  const cy = -bounds.minY + padding + titleHeight;

  return {
    rootNode,
    nodes,
    width,
    height,
    cx,
    cy,
    outerRadius,
    centerRadius,
    ringRadii,
    titleHeight,
  };
}
