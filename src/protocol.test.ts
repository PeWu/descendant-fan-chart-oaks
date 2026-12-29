// @vitest-environment jsdom
/**
 * End-to-end OAKS v1 MessageChannel protocol tests using `createMockPluginHost`.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPlugin, type SimpleData } from '@oaksjs/plugin';
import { createMockPluginHost } from '@oaksjs/devtools/test-harness';
import { createDescendantFanPluginCallbacks } from './index.js';
import { parseSettings } from './settings.js';

function createSampleData(): SimpleData {
  return {
    individuals: [
      {
        id: 'I1',
        name: { given: 'Jan', surname: 'Pieniążek', full: 'Jan Pieniążek' },
        sex: 'M',
        birth: { date: { year: 1820 } },
        death: { date: { year: 1890 } },
        famc: [],
        fams: ['F1'],
        mediaIds: [],
      },
      {
        id: 'I2',
        name: { given: 'Maria', surname: 'Pieniążek', full: 'Maria Pieniążek' },
        sex: 'F',
        birth: { date: { year: 1850 } },
        famc: ['F1'],
        fams: ['F2'],
        mediaIds: [],
      },
      {
        id: 'I3',
        name: { given: 'Adam', surname: 'Nowak', full: 'Adam Nowak' },
        sex: 'M',
        birth: { date: { year: 1878 } },
        famc: ['F2'],
        fams: [],
        mediaIds: [],
      },
    ],
    families: [
      { id: 'F1', husb: 'I1', children: ['I2'] },
      { id: 'F2', wife: 'I2', children: ['I3'] },
    ],
  };
}

describe('Descendant Fan Chart OAKS protocol integration', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '<div id="app"></div>';
  });

  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
  });

  it('completes full lifecycle: init, query, selection, re-root, settings, theme, locale, export & destroy', async () => {
    const host = createMockPluginHost<'simple'>({
      defaultData: createSampleData(),
      defaultComplete: false,
      sourceInfo: { isEager: true },
      allowedQueries: ['getDescendants', 'getPeople'],
    });
    const handle = createPlugin<'simple'>(createDescendantFanPluginCallbacks(), {
      port: host.port,
    });

    try {
      await host.waitForBooted();
      const ready = await host.init({ rootPersonId: 'I1', locale: 'en', theme: 'light' });

      await vi.waitFor(() => expect(document.querySelector('.dfc-wedge')).not.toBeNull());
      expect(ready.supportedExports).toEqual(['svg', 'png', 'print-html']);
      expect(ready.settingsSchema?.sections).toHaveLength(2);
      expect(host.queries).toHaveLength(1);
      expect(host.queries[0]?.method).toBe('getDescendants');

      // Eager source with complete: false should NOT display partial-dataset banner
      expect(document.querySelector<HTMLElement>('.oaks-notice')?.hidden).toBe(true);

      // Single click selects without re-rooting
      const childWedge = document.querySelector<SVGPathElement>('.dfc-wedge[data-person-id="I2"]')!;
      expect(childWedge).not.toBeNull();
      childWedge.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await vi.waitFor(() => expect(host.selectedPeople).toContain('I2'));
      expect(host.rootRequests).toHaveLength(0);
      expect(childWedge.getAttribute('aria-pressed')).toBe('true');

      // Hover shows tooltip and pointerleave hides it
      childWedge.dispatchEvent(new MouseEvent('pointermove', { clientX: 100, clientY: 120 }));
      const tooltip = document.querySelector<HTMLElement>('.dfc-tooltip')!;
      expect(tooltip.hidden).toBe(false);
      expect(tooltip.textContent).toContain('Maria Pieniążek');
      childWedge.dispatchEvent(new MouseEvent('pointerleave'));
      expect(tooltip.hidden).toBe(true);

      // Double click requests root person change
      childWedge.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      await vi.waitFor(() => expect(host.rootRequests).toContain('I2'));

      // Locale switch updates schema and uses Polish "osoba główna" terminology
      await host.setLocale('pl');
      await vi.waitFor(() =>
        expect(host.settingsSchemas.at(-1)?.sections[0]?.title).toBe('Geometria wachlarza'),
      );
      expect(
        document.querySelector('.dfc-wedge[data-person-id="I2"]')?.getAttribute('aria-label'),
      ).toContain('Osoba główna');

      // Theme switch updates document theme
      await host.setTheme('dark');
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

      // Cosmetic settings change does NOT trigger another query
      const beforeCosmetic = host.queries.length;
      await host.setSettings({ colorScheme: 'branch', showDates: false });
      await new Promise((r) => setTimeout(r, 20));
      expect(host.queries.length).toBe(beforeCosmetic);

      // Changing generations triggers a new getDescendants query
      await host.setSettings({ generations: 5, colorScheme: 'branch' });
      await vi.waitFor(() => expect(host.queries.length).toBe(beforeCosmetic + 1));

      // SVG export
      const svgExport = await host.exportChart('svg', { backgroundColor: '#ffffff' });
      expect(svgExport.mimeType).toBe('image/svg+xml');
      expect(String(svgExport.data)).toContain('<svg');
      expect(String(svgExport.data)).toContain('fill="#ffffff"');

      // Print-HTML export uses light theme and wraps SVG
      const htmlExport = await host.exportChart('print-html');
      expect(htmlExport.mimeType).toBe('text/html');
      expect(String(htmlExport.data)).toContain('<!DOCTYPE html>');
      expect(String(htmlExport.data)).toContain('<svg');

      // Unsupported export format rejects
      await expect(host.exportChart('pdf')).rejects.toThrow(/Unsupported export format/);

      // Clearing root shows empty state
      await host.setRootPerson(null);
      await vi.waitFor(() => expect(document.body.textContent).toContain('Wybierz osobę'));
    } finally {
      handle.destroy();
      host.close();
    }
  });

  it('normalizes and resets omitted settings via parseSettings', () => {
    const defaults = parseSettings(undefined);
    expect(defaults.maxGenerations).toBe(10);
    expect(defaults.angleDeg).toBe(360);
    expect(defaults.colorScheme).toBe('generation');
    expect(defaults.rotationDeg).toBe(0);

    const invalid = parseSettings({
      generations: 999,
      angle: '123',
      colorScheme: 'nope',
      rotation: -30,
    });
    expect(invalid.maxGenerations).toBe(10);
    expect(invalid.angleDeg).toBe(360);
    expect(invalid.colorScheme).toBe('generation');
    expect(invalid.rotationDeg).toBe(330);
  });
});
