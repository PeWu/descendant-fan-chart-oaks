import { describe, expect, it } from 'vitest';
import type { SimpleData, SimpleIndividual } from '@oaksjs/plugin/types';
import { buildDescendantTree, findNodeById, formatLifespan, formatPersonName } from './adapter.js';

function person(
  id: string,
  given: string,
  surname: string,
  sex: 'M' | 'F' | 'U' = 'M',
  extra: Partial<SimpleIndividual> = {},
): SimpleIndividual {
  return {
    id,
    name: { given, surname, full: `${given} ${surname}`.trim() },
    sex,
    famc: [],
    fams: [],
    mediaIds: [],
    ...extra,
  };
}

describe('buildDescendantTree', () => {
  it('returns null when root person does not exist', () => {
    const data: SimpleData = { individuals: [], families: [] };
    expect(
      buildDescendantTree(data, 'I999', { maxGenerations: 5, yearsOnly: true, locale: 'en' }),
    ).toBeNull();
  });

  it('builds a multi-generation tree with branch indices and trims empty outer rings', () => {
    const data: SimpleData = {
      individuals: [
        person('R', 'Jan', 'Pieniążek', 'M', {
          fams: ['F1'],
          birth: { date: { year: 1820 } },
          death: { date: { year: 1895 } },
        }),
        person('C1', 'Anna', 'Pieniążek', 'F', { famc: ['F1'], fams: ['F2'] }),
        person('C2', 'Piotr', 'Pieniążek', 'M', { famc: ['F1'] }),
        person('G1', 'Maria', 'Nowak', 'F', { famc: ['F2'] }),
        person('G2', 'Tomasz', 'Nowak', 'M', { famc: ['F2'] }),
      ],
      families: [
        { id: 'F1', husb: 'R', children: ['C1', 'C2'] },
        { id: 'F2', wife: 'C1', children: ['G1', 'G2'] },
      ],
    };

    const tree = buildDescendantTree(data, 'R', {
      maxGenerations: 15,
      yearsOnly: true,
      locale: 'en',
    })!;

    expect(tree.maxDepth).toBe(2);
    expect(tree.uniqueDescendantCount).toBe(4);
    expect(tree.totalNodes).toBe(5);
    expect(tree.duplicateCount).toBe(0);
    expect(tree.branchCount).toBe(2);
    expect(tree.hasMoreBeyondLimit).toBe(false);
    expect(tree.root.children[0]!.branchIndex).toBe(0);
    expect(tree.root.children[0]!.children[0]!.branchIndex).toBe(0);
    expect(tree.root.children[1]!.branchIndex).toBe(1);
    expect(tree.root.children[0]!.descendantCount).toBe(2);
    expect(tree.root.children[1]!.descendantCount).toBe(0);
    expect(formatLifespan(tree.root)).toBe('1820–1895');
  });

  it('deduplicates pedigree collapse without re-expanding duplicate subtrees', () => {
    // R -> C1, C2; C1 + C2 -> Shared; Shared -> Leaf
    const data: SimpleData = {
      individuals: [
        person('R', 'Root', 'Test', 'M', { fams: ['F1'] }),
        person('C1', 'Child', 'One', 'M', { famc: ['F1'], fams: ['F2'] }),
        person('C2', 'Child', 'Two', 'F', { famc: ['F1'], fams: ['F2'] }),
        person('S', 'Shared', 'Desc', 'F', { famc: ['F2'], fams: ['F3'] }),
        person('L', 'Leaf', 'Desc', 'M', { famc: ['F3'] }),
      ],
      families: [
        { id: 'F1', husb: 'R', children: ['C1', 'C2'] },
        { id: 'F2', husb: 'C1', wife: 'C2', children: ['S'] },
        { id: 'F3', wife: 'S', children: ['L'] },
      ],
    };

    const tree = buildDescendantTree(data, 'R', {
      maxGenerations: 6,
      yearsOnly: true,
      locale: 'en',
    })!;

    expect(tree.uniqueDescendantCount).toBe(4);
    expect(tree.duplicateCount).toBe(1);
    expect(tree.totalNodes).toBe(6); // R, C1, S, L, C2, S(dup)

    const primaryS = tree.root.children[0]!.children[0]!;
    const dupS = tree.root.children[1]!.children[0]!;
    expect(primaryS.isDuplicate).toBe(false);
    expect(primaryS.children).toHaveLength(1);
    expect(dupS.isDuplicate).toBe(true);
    expect(dupS.children).toHaveLength(0);
    expect(dupS.hasMoreDescendants).toBe(true);
    expect(findNodeById(tree.root, 'S')).toBe(primaryS);
  });

  it('guards against cycles in malformed graphs', () => {
    const data: SimpleData = {
      individuals: [
        person('A', 'Alpha', 'One', 'M', { fams: ['F1'], famc: ['F2'] }),
        person('B', 'Beta', 'One', 'F', { fams: ['F2'], famc: ['F1'] }),
      ],
      families: [
        { id: 'F1', husb: 'A', children: ['B'] },
        { id: 'F2', wife: 'B', children: ['A'] },
      ],
    };

    const tree = buildDescendantTree(data, 'A', {
      maxGenerations: 10,
      yearsOnly: true,
      locale: 'en',
    })!;

    expect(tree.uniqueDescendantCount).toBe(1);
    expect(tree.maxDepth).toBe(1);
    expect(tree.root.children[0]!.id).toBe('B');
    expect(tree.root.children[0]!.children).toHaveLength(0);
  });

  it('marks hasMoreDescendants at generation cap and for unloaded child IDs', () => {
    const data: SimpleData = {
      individuals: [
        person('R', 'Root', 'A', 'M', { fams: ['F1'] }),
        person('C1', 'Child', 'A', 'F', { famc: ['F1'], fams: ['F2'] }),
        person('G1', 'Grand', 'A', 'M', { famc: ['F2'], fams: ['F3'] }),
      ],
      families: [
        { id: 'F1', husb: 'R', children: ['C1'] },
        { id: 'F2', wife: 'C1', children: ['G1'] },
        { id: 'F3', husb: 'G1', children: ['MISSING_GREAT_GRAND'] },
      ],
    };

    const capped = buildDescendantTree(data, 'R', {
      maxGenerations: 2,
      yearsOnly: true,
      locale: 'en',
    })!;
    expect(capped.maxDepth).toBe(1);
    expect(capped.hasMoreBeyondLimit).toBe(true);
    expect(capped.root.children[0]!.hasMoreDescendants).toBe(true);

    const unloaded = buildDescendantTree(data, 'R', {
      maxGenerations: 5,
      yearsOnly: true,
      locale: 'en',
    })!;
    expect(unloaded.maxDepth).toBe(2);
    expect(unloaded.hasMoreBeyondLimit).toBe(true);
    expect(unloaded.root.children[0]!.children[0]!.hasMoreDescendants).toBe(true);
  });

  it('deduplicates repeated child references on the same parent and formats names', () => {
    const data: SimpleData = {
      individuals: [
        person('R', 'Jan Karol', 'Kowalski', 'M', { fams: ['F1', 'F2'] }),
        person('C', '', '', 'U', { famc: ['F1', 'F2'] }),
      ],
      families: [
        { id: 'F1', husb: 'R', children: ['C'] },
        { id: 'F2', husb: 'R', children: ['C'] },
      ],
    };

    const tree = buildDescendantTree(data, 'R', {
      maxGenerations: 4,
      yearsOnly: true,
      locale: 'en',
    })!;
    expect(tree.root.children).toHaveLength(1);
    expect(formatPersonName(tree.root, { givenFirst: true, firstNameOnly: true })).toBe(
      'Jan Kowalski',
    );
    expect(formatPersonName(tree.root, { givenFirst: false, firstNameOnly: true })).toBe(
      'Kowalski Jan',
    );
    expect(formatPersonName(tree.root.children[0]!, { fallback: 'N.N.' })).toBe('N.N.');
  });
});
