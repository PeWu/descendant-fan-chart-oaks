// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import type { SimpleData, SimpleFamily, SimpleIndividual } from '@oaksjs/plugin/types';
import { buildDescendantTree } from './adapter.js';
import type { ColorSchemeId } from './colors.js';
import { getMessages } from './i18n.js';
import { computePolarLayout, type FanAngleDeg } from './layout.js';
import { renderDescendantFan, updateFanSelection } from './renderer.js';

function createLargeTree(totalDescendants: number): SimpleData {
  const individuals: SimpleIndividual[] = [
    {
      id: 'I0',
      name: { given: 'Jan', surname: 'Pieniążek', full: 'Jan Pieniążek' },
      sex: 'M',
      birth: { date: { year: 1800 } },
      death: { date: { year: 1875 } },
      famc: [],
      fams: [],
      mediaIds: [],
    },
  ];
  const families: SimpleFamily[] = [];
  let created = 0;
  let parentIdx = 0;

  while (created < totalDescendants) {
    const parent = individuals[parentIdx++]!;
    const famId = `F${parentIdx}`;
    const children: string[] = [];
    const branchSize = Math.min(4, totalDescendants - created);
    for (let k = 0; k < branchSize; k++) {
      created += 1;
      const cid = `I${created}`;
      children.push(cid);
      individuals.push({
        id: cid,
        name: {
          given: `Person${created}`,
          surname: created % 2 === 0 ? 'Nowak' : 'Pieniążek',
          full: `Person${created}`,
        },
        sex: created % 2 === 0 ? 'F' : 'M',
        birth: { date: { year: 1825 + Math.floor(Math.log2(created + 1)) * 22 } },
        famc: [famId],
        fams: [],
        mediaIds: [],
      });
    }
    parent.fams.push(famId);
    families.push({ id: famId, husb: parent.id, children });
  }

  return { individuals, families };
}

describe('computePolarLayout & renderDescendantFan', () => {
  it('assigns leaf-weighted angular spans', () => {
    const data: SimpleData = {
      individuals: [
        {
          id: 'R',
          name: { given: 'R', full: 'R' },
          sex: 'U',
          famc: [],
          fams: ['F0'],
          mediaIds: [],
        },
        {
          id: 'A',
          name: { given: 'A', full: 'A' },
          sex: 'U',
          famc: ['F0'],
          fams: ['FA'],
          mediaIds: [],
        },
        {
          id: 'B',
          name: { given: 'B', full: 'B' },
          sex: 'U',
          famc: ['F0'],
          fams: [],
          mediaIds: [],
        },
        {
          id: 'A1',
          name: { given: 'A1', full: 'A1' },
          sex: 'U',
          famc: ['FA'],
          fams: [],
          mediaIds: [],
        },
        {
          id: 'A2',
          name: { given: 'A2', full: 'A2' },
          sex: 'U',
          famc: ['FA'],
          fams: [],
          mediaIds: [],
        },
        {
          id: 'A3',
          name: { given: 'A3', full: 'A3' },
          sex: 'U',
          famc: ['FA'],
          fams: [],
          mediaIds: [],
        },
      ],
      families: [
        { id: 'F0', husb: 'R', children: ['A', 'B'] },
        { id: 'FA', husb: 'A', children: ['A1', 'A2', 'A3'] },
      ],
    };
    const tree = buildDescendantTree(data, 'R', {
      maxGenerations: 5,
      yearsOnly: true,
      locale: 'en',
    })!;
    const layout = computePolarLayout(tree, {
      angleDeg: 360,
      rotationDeg: 0,
      dimensions: 1000,
      hasTitle: false,
    });

    const nodeA = layout.nodes.find((n) => n.data.id === 'A')!;
    const nodeB = layout.nodes.find((n) => n.data.id === 'B')!;
    const spanA = nodeA.x1 - nodeA.x0;
    const spanB = nodeB.x1 - nodeB.x0;
    expect(spanA / spanB).toBeCloseTo(3, 5);
  });

  it('produces tight viewBox dimensions for 90, 180, 270, and 360 degree fans', () => {
    const data = createLargeTree(12);
    const tree = buildDescendantTree(data, 'I0', {
      maxGenerations: 6,
      yearsOnly: true,
      locale: 'en',
    })!;
    const sizes = new Map<FanAngleDeg, { width: number; height: number }>();
    for (const angleDeg of [90, 180, 270, 360] as FanAngleDeg[]) {
      const l = computePolarLayout(tree, {
        angleDeg,
        rotationDeg: 0,
        dimensions: 1000,
        hasTitle: false,
      });
      sizes.set(angleDeg, { width: l.width, height: l.height });
    }
    expect(sizes.get(180)!.height).toBeLessThan(sizes.get(360)!.height);
    expect(sizes.get(90)!.width).toBeLessThan(sizes.get(180)!.width);
  });

  it('renders all color schemes in light and dark themes and omits interactive attrs when non-interactive', () => {
    const data = createLargeTree(10);
    const tree = buildDescendantTree(data, 'I0', {
      maxGenerations: 6,
      yearsOnly: true,
      locale: 'en',
    })!;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const schemes: ColorSchemeId[] = [
      'generation',
      'branch',
      'sex',
      'surname',
      'birthYear',
      'lifespan',
      'none',
    ];

    for (const theme of ['light', 'dark'] as const) {
      for (const colorScheme of schemes) {
        renderDescendantFan(svg, tree, {
          angleDeg: 360,
          rotationDeg: 0,
          colorScheme,
          showChildRing: true,
          highlightDuplicates: true,
          showDates: true,
          givenFirst: true,
          firstNameOnly: false,
          invertBottomText: true,
          showStats: true,
          theme,
          selectedPersonId: null,
          messages: getMessages('en'),
          interactive: false,
          title: 'Test Chart',
          backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
        });
        expect(svg.querySelectorAll('.dfc-wedge')).toHaveLength(11);
        expect(svg.querySelector('.dfc-wedge')?.getAttribute('tabindex')).toBeNull();
        expect(svg.querySelector('.dfc-wedge')?.getAttribute('role')).toBeNull();
        expect(svg.querySelector('.dfc-title')?.textContent).toBe('Test Chart');
      }
    }
  });

  it('renders 1,050 descendants smoothly and highlights duplicate occurrences in place', () => {
    const data = createLargeTree(1050);
    const tree = buildDescendantTree(data, 'I0', {
      maxGenerations: 10,
      yearsOnly: true,
      locale: 'en',
    })!;
    expect(tree.uniqueDescendantCount).toBe(1050);

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const size = renderDescendantFan(svg, tree, {
      angleDeg: 360,
      rotationDeg: 0,
      colorScheme: 'generation',
      showChildRing: true,
      highlightDuplicates: true,
      showDates: true,
      givenFirst: true,
      firstNameOnly: false,
      invertBottomText: true,
      showStats: true,
      theme: 'dark',
      selectedPersonId: null,
      messages: getMessages('en'),
      interactive: true,
    });

    expect(size.width).toBeGreaterThan(1000);
    expect(svg.querySelectorAll('.dfc-wedge')).toHaveLength(1051);
    expect(svg.textContent).toContain('1,050 descendants');

    updateFanSelection(svg, 'I3');
    expect(svg.querySelectorAll('.dfc-selection-ring')).toHaveLength(1);
    expect(svg.querySelector('.dfc-wedge[data-person-id="I3"]')?.getAttribute('aria-pressed')).toBe(
      'true',
    );

    updateFanSelection(svg, null);
    expect(svg.querySelectorAll('.dfc-selection-ring')).toHaveLength(0);
  });
});
