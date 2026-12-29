/**
 * Adapter converting OAKS `SimpleData` into a cycle-safe, pedigree-collapse-aware descendant tree.
 */

import type { SimpleData, SimpleDate, SimpleIndividual } from '@oaksjs/plugin/types';
import { formatSimpleDate, formatYear, indexSimpleData } from '@oaksjs/plugin/helpers';

export interface DescendantNode {
  id: string;
  /** Unique key per rendered occurrence (distinguishes duplicate paths in pedigree collapse). */
  key: string;
  /** `0` for the root person, `1` for children, etc. */
  generation: number;
  /** Index of the first-generation ancestor branch (`-1` for root). */
  branchIndex: number;
  given: string;
  surname: string;
  sex: 'M' | 'F' | 'U';
  birthYear: number | null;
  deathYear: number | null;
  birthDisplay: string;
  deathDisplay: string;
  /** Number of unique descendants strictly below this person within the loaded generation cap. */
  descendantCount: number;
  /** True when the person has at least one child in `SimpleData`. */
  hasChildren: boolean;
  /** True when the person has children not expanded (depth cutoff or duplicate collapse). */
  hasMoreDescendants: boolean;
  /** True when this person was already expanded elsewhere via pedigree collapse. */
  isDuplicate: boolean;
  children: DescendantNode[];
}

export interface DescendantTree {
  root: DescendantNode;
  /** Deepest generation rendered (`0` when root has no children). */
  maxDepth: number;
  /** Unique descendants strictly below the root within `maxGenerations`. */
  uniqueDescendantCount: number;
  /** Total rendered nodes including root and duplicate occurrences. */
  totalNodes: number;
  /** Number of duplicate-path nodes created due to pedigree collapse. */
  duplicateCount: number;
  /** Number of first-generation child branches. */
  branchCount: number;
  /** True when at least one node at the `maxGenerations` boundary has further children. */
  hasMoreBeyondLimit: boolean;
}

export interface AdapterOptions {
  /** Maximum total rings including the root (`2` = root + children). */
  maxGenerations: number;
  /** When true, show only years (with qualifiers); otherwise compact localized dates. */
  yearsOnly: boolean;
  /** BCP-47 locale tag for compact date formatting. */
  locale: string;
}

function getNumericYear(date: SimpleDate | undefined): number | null {
  return typeof date?.year === 'number' && Number.isFinite(date.year) ? date.year : null;
}

function formatDateText(date: SimpleDate | undefined, yearsOnly: boolean, locale: string): string {
  if (!date) return '';
  if (yearsOnly) {
    return formatYear(date, { locale, compact: true }).trim();
  }
  return formatSimpleDate(date, { locale, compact: true }).trim();
}

function extractNames(ind: SimpleIndividual): { given: string; surname: string } {
  const given = (ind.name.given ?? '').trim();
  const surname = (ind.name.surname ?? '').trim();
  if (given || surname) {
    return { given, surname };
  }
  const full = (ind.name.full ?? '').trim();
  if (!full) return { given: '', surname: '' };
  const tokens = full.split(/\s+/);
  if (tokens.length === 1) return { given: tokens[0]!, surname: '' };
  return {
    given: tokens.slice(0, -1).join(' '),
    surname: tokens[tokens.length - 1]!,
  };
}

/**
 * Builds a descendant hierarchy rooted at `rootPersonId`.
 *
 * - Strictly prevents cycles via the active ancestry path.
 * - Handles pedigree collapse by rendering repeat appearances as leaf nodes (`isDuplicate: true`)
 *   instead of re-expanding their entire subtrees exponentially.
 * - Preserves family and child order while deduplicating repeated child links on the same parent.
 */
export function buildDescendantTree(
  data: SimpleData,
  rootPersonId: string,
  options: AdapterOptions,
): DescendantTree | null {
  const index = indexSimpleData(data);
  const rootInd = index.getPerson(rootPersonId);
  if (!rootInd) return null;

  const maxAllowedDepth = Math.max(0, options.maxGenerations - 1);

  const hasAnyUnloadedChild = (ind: SimpleIndividual, exclude: Set<string>): boolean => {
    for (const fid of ind.fams) {
      const fam = index.getFamily(fid);
      if (!fam) continue;
      for (const cid of fam.children) {
        if (cid === ind.id || exclude.has(cid)) continue;
        if (!index.getPerson(cid)) return true;
      }
    }
    return false;
  };

  const getDirectChildren = (ind: SimpleIndividual): SimpleIndividual[] => {
    const seen = new Set<string>();
    const result: SimpleIndividual[] = [];
    for (const fid of ind.fams) {
      const fam = index.getFamily(fid);
      if (!fam) continue;
      for (const cid of fam.children) {
        if (seen.has(cid)) continue;
        seen.add(cid);
        const child = index.getPerson(cid);
        if (child) result.push(child);
      }
    }
    return result;
  };

  // Memoized unique descendant sets per (personId, remainingDepth) over reachable people.
  // Any traversal that encounters an active cycle edge avoids poisoning the cache.
  const memoSets = new Map<string, Set<string>>();
  const inProgress = new Set<string>();
  const getDescendantSet = (
    ind: SimpleIndividual,
    remainingDepth: number,
  ): { ids: Set<string>; cyclic: boolean } => {
    if (remainingDepth <= 0) return { ids: new Set(), cyclic: false };
    const cacheKey = `${ind.id}@${remainingDepth}`;
    const cached = memoSets.get(cacheKey);
    if (cached) return { ids: cached, cyclic: false };

    const ids = new Set<string>();
    inProgress.add(ind.id);
    let cyclic = false;
    for (const child of getDirectChildren(ind)) {
      if (inProgress.has(child.id)) {
        cyclic = true;
        continue;
      }
      ids.add(child.id);
      if (remainingDepth > 1) {
        const sub = getDescendantSet(child, remainingDepth - 1);
        if (sub.cyclic) cyclic = true;
        for (const id of sub.ids) ids.add(id);
      }
    }
    inProgress.delete(ind.id);
    if (!cyclic) {
      memoSets.set(cacheKey, ids);
    }
    return { ids, cyclic };
  };

  const expandedIds = new Set<string>();
  const uniqueDescendants = new Set<string>();
  let occurrenceSeq = 0;
  let maxDepth = 0;
  let totalNodes = 0;
  let duplicateCount = 0;
  let hasMoreBeyondLimit = false;

  const buildNode = (
    ind: SimpleIndividual,
    generation: number,
    branchIndex: number,
    ancestryPath: Set<string>,
  ): DescendantNode => {
    totalNodes += 1;
    if (generation > maxDepth) maxDepth = generation;
    if (generation > 0) uniqueDescendants.add(ind.id);

    const { given, surname } = extractNames(ind);
    const sex: 'M' | 'F' | 'U' = ind.sex === 'M' || ind.sex === 'F' ? ind.sex : 'U';
    const directChildren = getDirectChildren(ind).filter(
      (child) => !ancestryPath.has(child.id) && child.id !== ind.id,
    );
    const hasUnloaded = hasAnyUnloadedChild(ind, ancestryPath);
    const hasChildren = directChildren.length > 0 || hasUnloaded;
    const isDuplicate = expandedIds.has(ind.id);
    if (isDuplicate) duplicateCount += 1;

    const remainingDepth = Math.max(0, maxAllowedDepth - generation);
    const descendantCount = getDescendantSet(ind, remainingDepth).ids.size;

    const node: DescendantNode = {
      id: ind.id,
      key: `${ind.id}#${++occurrenceSeq}`,
      generation,
      branchIndex,
      given,
      surname,
      sex,
      birthYear: getNumericYear(ind.birth?.date),
      deathYear: getNumericYear(ind.death?.date),
      birthDisplay: formatDateText(ind.birth?.date, options.yearsOnly, options.locale),
      deathDisplay: formatDateText(ind.death?.date, options.yearsOnly, options.locale),
      descendantCount,
      hasChildren,
      hasMoreDescendants: false,
      isDuplicate,
      children: [],
    };

    if (isDuplicate) {
      node.hasMoreDescendants = hasChildren;
      return node;
    }

    expandedIds.add(ind.id);

    if (hasChildren) {
      if (generation < maxAllowedDepth) {
        const nextPath = new Set(ancestryPath);
        nextPath.add(ind.id);
        directChildren.forEach((child, idx) => {
          const childBranch = generation === 0 ? idx : branchIndex;
          node.children.push(buildNode(child, generation + 1, childBranch, nextPath));
        });
        if (hasUnloaded) {
          node.hasMoreDescendants = true;
          hasMoreBeyondLimit = true;
        }
      } else {
        node.hasMoreDescendants = true;
        hasMoreBeyondLimit = true;
      }
    }

    return node;
  };

  const root = buildNode(rootInd, 0, -1, new Set());
  return {
    root,
    maxDepth,
    uniqueDescendantCount: uniqueDescendants.size,
    totalNodes,
    duplicateCount,
    branchCount: root.children.length,
    hasMoreBeyondLimit,
  };
}

/** Formats a person's display name according to `givenFirst` and `firstNameOnly`. */
export function formatPersonName(
  node: Pick<DescendantNode, 'given' | 'surname'>,
  options: { givenFirst?: boolean; firstNameOnly?: boolean; fallback?: string } = {},
): string {
  const { givenFirst = true, firstNameOnly = false, fallback = 'N.N.' } = options;
  const given = firstNameOnly ? (node.given.split(/\s+/)[0] ?? '') : node.given;
  const surname = node.surname;
  const combined = givenFirst ? `${given} ${surname}` : `${surname} ${given}`;
  return combined.trim() || fallback;
}

/** Formats a compact lifespan string like `1842–1915`, `1842`, or `–1915`. */
export function formatLifespan(
  node: Pick<DescendantNode, 'birthDisplay' | 'deathDisplay'>,
): string {
  const b = node.birthDisplay;
  const d = node.deathDisplay;
  if (b && d) return `${b}–${d}`;
  if (b) return b;
  if (d) return `–${d}`;
  return '';
}

/** Depth-first search for the first occurrence matching `id` (preferring the primary non-duplicate). */
export function findNodeById(root: DescendantNode | null, id: string): DescendantNode | null {
  if (!root) return null;
  let duplicateHit: DescendantNode | null = null;
  const stack: DescendantNode[] = [root];
  while (stack.length > 0) {
    const cur = stack.pop()!;
    if (cur.id === id) {
      if (!cur.isDuplicate) return cur;
      duplicateHit ??= cur;
    }
    for (let i = cur.children.length - 1; i >= 0; i--) {
      stack.push(cur.children[i]!);
    }
  }
  return duplicateHit;
}
