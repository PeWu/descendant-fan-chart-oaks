/**
 * Color palettes and automatic contrast resolution for the Descendant Fan Chart.
 */

import type { ThemeMode } from '@oaksjs/plugin';
import type { DescendantNode, DescendantTree } from './adapter.js';

export type ColorSchemeId =
  'generation' | 'branch' | 'sex' | 'surname' | 'birthYear' | 'lifespan' | 'none';

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface ColorResolver {
  fillFor: (node: DescendantNode) => string;
  textFor: (fill: string) => string;
  strokeColor: string;
  childRingColor: string;
  moreRingColor: string;
  surfaceBg: string;
  titleColor: string;
}

// Gramps-inspired warm-to-cool generation progression (orange -> amber -> yellow -> green -> cyan).
const GEN_STOPS_LIGHT: Rgb[] = [
  { r: 245, g: 168, b: 92 },
  { r: 246, g: 194, b: 68 },
  { r: 240, g: 224, b: 78 },
  { r: 174, g: 224, b: 82 },
  { r: 92, g: 196, b: 102 },
  { r: 48, g: 172, b: 126 },
  { r: 48, g: 186, b: 192 },
  { r: 86, g: 196, b: 226 },
];

const GEN_STOPS_DARK: Rgb[] = [
  { r: 217, g: 128, b: 44 },
  { r: 224, g: 164, b: 36 },
  { r: 204, g: 192, b: 42 },
  { r: 128, g: 184, b: 48 },
  { r: 48, g: 158, b: 72 },
  { r: 24, g: 136, b: 104 },
  { r: 28, g: 158, b: 172 },
  { r: 56, g: 174, b: 208 },
];

const SURNAME_PALETTE_LIGHT = [
  '#93c5fd',
  '#fda4af',
  '#fcd34d',
  '#86efac',
  '#c4b5fd',
  '#fdba74',
  '#67e8f9',
  '#f9a8d4',
  '#bef264',
  '#a5b4fc',
  '#5eead4',
  '#fca5a5',
];

const SURNAME_PALETTE_DARK = [
  '#2563eb',
  '#be123c',
  '#b45309',
  '#15803d',
  '#6d28d9',
  '#c2410c',
  '#0e7490',
  '#a21caf',
  '#4d7c0f',
  '#4338ca',
  '#0f766e',
  '#b91c1c',
];

const YEAR_STOPS_LIGHT: Rgb[] = [
  { r: 253, g: 230, b: 138 },
  { r: 134, g: 239, b: 172 },
  { r: 56, g: 189, b: 248 },
];

const YEAR_STOPS_DARK: Rgb[] = [
  { r: 180, g: 83, b: 9 },
  { r: 21, g: 128, b: 61 },
  { r: 3, g: 105, b: 161 },
];

const LIFESPAN_STOPS_LIGHT: Rgb[] = [
  { r: 252, g: 165, b: 165 },
  { r: 253, g: 224, b: 71 },
  { r: 74, g: 222, b: 128 },
];

const LIFESPAN_STOPS_DARK: Rgb[] = [
  { r: 185, g: 28, b: 28 },
  { r: 161, g: 98, b: 7 },
  { r: 21, g: 128, b: 61 },
];

function toHex({ r, g, b }: Rgb): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

function interpolateStops(stops: Rgb[], t: number): Rgb {
  const clamped = Math.max(0, Math.min(1, t));
  if (stops.length === 0) return { r: 148, g: 163, b: 184 };
  if (stops.length === 1 || clamped === 0) return stops[0]!;
  if (clamped === 1) return stops[stops.length - 1]!;
  const scaled = clamped * (stops.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const a = stops[idx]!;
  const b = stops[idx + 1]!;
  return {
    r: a.r + (b.r - a.r) * frac,
    g: a.g + (b.g - a.g) * frac,
    b: a.b + (b.b - a.b) * frac,
  };
}

function hslToRgb(hDeg: number, sPct: number, lPct: number): Rgb {
  const h = ((hDeg % 360) + 360) % 360;
  const s = Math.max(0, Math.min(100, sPct)) / 100;
  const l = Math.max(0, Math.min(100, lPct)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (h < 60) [r1, g1, b1] = [c, x, 0];
  else if (h < 120) [r1, g1, b1] = [x, c, 0];
  else if (h < 180) [r1, g1, b1] = [0, c, x];
  else if (h < 240) [r1, g1, b1] = [0, x, c];
  else if (h < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return { r: (r1 + m) * 255, g: (g1 + m) * 255, b: (b1 + m) * 255 };
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function parseHexRgb(hex: string): Rgb | null {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = Number.parseInt(clean[0]! + clean[0]!, 16);
    const g = Number.parseInt(clean[1]! + clean[1]!, 16);
    const b = Number.parseInt(clean[2]! + clean[2]!, 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : { r, g, b };
  }
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : { r, g, b };
  }
  return null;
}

function relativeLuminance({ r, g, b }: Rgb): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/** Creates a theme-aware color resolver for a given descendant tree and color scheme. */
export function createColorResolver(
  tree: DescendantTree,
  scheme: ColorSchemeId,
  theme: ThemeMode,
  highlightDuplicates: boolean,
): ColorResolver {
  const isDark = theme === 'dark';
  const rootFill = isDark ? '#1e293b' : '#ffffff';
  const neutralFill = isDark ? '#334155' : '#e2e8f0';
  const duplicateFill = isDark ? '#6b21a8' : '#e9d5ff';

  let minYear = Infinity;
  let maxYear = -Infinity;
  if (scheme === 'birthYear') {
    const stack: DescendantNode[] = [tree.root];
    while (stack.length > 0) {
      const n = stack.pop()!;
      if (n.birthYear !== null) {
        if (n.birthYear < minYear) minYear = n.birthYear;
        if (n.birthYear > maxYear) maxYear = n.birthYear;
      }
      for (const c of n.children) stack.push(c);
    }
  }

  const maxDepth = Math.max(1, tree.maxDepth);
  const branchCount = Math.max(1, tree.branchCount);
  const textCache = new Map<string, string>();

  const fillFor = (node: DescendantNode): string => {
    if (highlightDuplicates && node.isDuplicate) return duplicateFill;
    if (node.generation === 0) return rootFill;

    switch (scheme) {
      case 'generation': {
        const stops = isDark ? GEN_STOPS_DARK : GEN_STOPS_LIGHT;
        const t = maxDepth <= 1 ? 0 : (node.generation - 1) / (maxDepth - 1);
        return toHex(interpolateStops(stops, t));
      }
      case 'branch': {
        const hue = (node.branchIndex / branchCount) * 360 + 18;
        const depthFrac = Math.min(1, (node.generation - 1) / Math.max(1, maxDepth));
        const sat = isDark ? 62 - depthFrac * 12 : 68 - depthFrac * 12;
        const light = isDark ? 36 + depthFrac * 12 : 76 - depthFrac * 14;
        return toHex(hslToRgb(hue, sat, light));
      }
      case 'sex': {
        if (node.sex === 'M') return isDark ? '#2563eb' : '#93c5fd';
        if (node.sex === 'F') return isDark ? '#be185d' : '#f9a8d4';
        return neutralFill;
      }
      case 'surname': {
        const key = node.surname.trim().toLocaleLowerCase();
        if (!key) return neutralFill;
        const palette = isDark ? SURNAME_PALETTE_DARK : SURNAME_PALETTE_LIGHT;
        return palette[hashString(key) % palette.length]!;
      }
      case 'birthYear': {
        if (node.birthYear === null || !Number.isFinite(minYear)) return neutralFill;
        const span = maxYear - minYear;
        const t = span > 0 ? (node.birthYear - minYear) / span : 0.5;
        return toHex(interpolateStops(isDark ? YEAR_STOPS_DARK : YEAR_STOPS_LIGHT, t));
      }
      case 'lifespan': {
        if (node.birthYear === null || node.deathYear === null) return neutralFill;
        const age = node.deathYear - node.birthYear;
        if (age < 0 || age > 125) return neutralFill;
        const t = Math.min(1, age / 90);
        return toHex(interpolateStops(isDark ? LIFESPAN_STOPS_DARK : LIFESPAN_STOPS_LIGHT, t));
      }
      case 'none': {
        const even = node.generation % 2 === 0;
        if (isDark) return even ? '#334155' : '#475569';
        return even ? '#e2e8f0' : '#f1f5f9';
      }
    }
  };

  const textFor = (fill: string): string => {
    const cached = textCache.get(fill);
    if (cached) return cached;
    const rgb = parseHexRgb(fill);
    const color = rgb && relativeLuminance(rgb) < 0.42 ? '#f8fafc' : '#0f172a';
    textCache.set(fill, color);
    return color;
  };

  return {
    fillFor,
    textFor,
    strokeColor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(15, 23, 42, 0.45)',
    childRingColor: isDark ? 'rgba(248, 250, 252, 0.35)' : 'rgba(15, 23, 42, 0.28)',
    moreRingColor: isDark ? '#38bdf8' : '#0284c7',
    surfaceBg: isDark ? '#0f172a' : '#ffffff',
    titleColor: isDark ? '#f8fafc' : '#0f172a',
  };
}
