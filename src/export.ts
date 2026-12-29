/**
 * Detached-SVG export pipeline for SVG, PNG, and printable HTML outputs.
 */

import type { ExportFormat, ExportOptions, ExportResult, ThemeMode } from '@oaksjs/plugin';
import {
  isColorDark,
  sanitizeCssColor,
  serializeSvg,
  svgToPngArrayBuffer,
  wrapSvgPrintHtml,
} from '@oaksjs/plugin/helpers';
import { formatPersonName, type DescendantTree } from './adapter.js';
import { resolveLocale, type FanMessages } from './i18n.js';
import { renderDescendantFan } from './renderer.js';
import type { PluginSettings } from './settings.js';

export interface FanExportParams {
  tree: DescendantTree;
  rootPersonId: string | null;
  settings: PluginSettings;
  theme: ThemeMode;
  locale?: string;
  messages: FanMessages;
  format: ExportFormat;
  options?: ExportOptions;
}

/**
 * Renders the descendant fan chart onto a clean detached `<svg>` (with title, no selection ring,
 * and no interactive attributes) and serializes it into the requested OAKS `ExportFormat`.
 */
export async function exportFanChart(params: FanExportParams): Promise<ExportResult> {
  const { tree, rootPersonId, settings, theme, locale, messages, format, options } = params;

  if (format !== 'svg' && format !== 'png' && format !== 'print-html') {
    throw new Error(`Unsupported export format: ${String(format)}`);
  }

  const exportSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const defaultBg = theme === 'dark' ? '#0f172a' : '#ffffff';
  const sanitizedBg =
    typeof options?.backgroundColor === 'string' && options.backgroundColor.trim()
      ? sanitizeCssColor(options.backgroundColor, defaultBg)
      : undefined;

  const renderTheme: ThemeMode =
    format === 'print-html'
      ? 'light'
      : sanitizedBg !== undefined
        ? isColorDark(sanitizedBg, theme === 'dark')
          ? 'dark'
          : 'light'
        : theme;

  const rootLabel = formatPersonName(tree.root, {
    givenFirst: settings.givenFirst,
    fallback: messages.unnamed,
  });
  const customTitle =
    typeof options?.title === 'string' && options.title.trim() ? options.title.trim() : null;
  const title = customTitle ?? rootLabel;
  const explicitBg =
    format === 'svg'
      ? (sanitizedBg ?? (renderTheme === 'dark' ? '#0f172a' : '#ffffff'))
      : undefined;

  renderDescendantFan(exportSvg, tree, {
    angleDeg: settings.angleDeg,
    rotationDeg: settings.rotationDeg,
    colorScheme: settings.colorScheme,
    showChildRing: settings.showChildRing,
    highlightDuplicates: settings.highlightDuplicates,
    showDates: settings.showDates,
    givenFirst: settings.givenFirst,
    firstNameOnly: settings.firstNameOnly,
    invertBottomText: settings.invertBottomText,
    showStats: settings.showStats,
    theme: renderTheme,
    selectedPersonId: null,
    messages,
    dimensions: 1200,
    title,
    backgroundColor: explicitBg,
    interactive: false,
  });

  const safeBase = (rootPersonId || 'descendant-fan').replace(/[^a-zA-Z0-9_-]+/g, '_');

  if (format === 'svg') {
    const data = await serializeSvg(exportSvg, { inlineBlobImages: false });
    return {
      mimeType: 'image/svg+xml',
      data,
      filename: `${safeBase}-descendant-fan.svg`,
    };
  }

  if (format === 'png') {
    const scale = typeof options?.scale === 'number' && options.scale > 0 ? options.scale : 2;
    const backgroundColor = sanitizedBg ?? (renderTheme === 'dark' ? '#0f172a' : '#ffffff');
    const data = await svgToPngArrayBuffer(exportSvg, {
      scale,
      backgroundColor,
      inlineBlobImages: false,
    });
    return {
      mimeType: 'image/png',
      data,
      filename: `${safeBase}-descendant-fan.png`,
    };
  }

  const svgText = await serializeSvg(exportSvg, { inlineBlobImages: false });
  const lang = resolveLocale(locale);
  const docTitle = customTitle ?? `${messages.title} — ${rootLabel}`;
  const html = wrapSvgPrintHtml(svgText, {
    title: docTitle,
    locale: lang,
    orientation: 'landscape',
  });
  return {
    mimeType: 'text/html',
    data: html,
    filename: `${safeBase}-descendant-fan.html`,
  };
}
