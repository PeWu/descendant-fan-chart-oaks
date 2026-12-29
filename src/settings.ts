/**
 * Declarative OAKS settings schema and typed parser for the Descendant Fan Chart plugin.
 */

import type { SettingsSchema, SettingsValues } from '@oaksjs/plugin';
import { mergeSettings } from '@oaksjs/plugin/helpers';
import type { ColorSchemeId } from './colors.js';
import { getMessages } from './i18n.js';
import type { FanAngleDeg } from './layout.js';

export const MIN_GENERATIONS = 2;
export const MAX_GENERATIONS = 20;

export interface PluginSettings {
  maxGenerations: number;
  angleDeg: FanAngleDeg;
  colorScheme: ColorSchemeId;
  showChildRing: boolean;
  highlightDuplicates: boolean;
  rotationDeg: number;
  showDates: boolean;
  yearsOnly: boolean;
  givenFirst: boolean;
  firstNameOnly: boolean;
  invertBottomText: boolean;
  showStats: boolean;
}

export const DEFAULT_RAW_SETTINGS: SettingsValues = {
  generations: 10,
  angle: '360',
  colorScheme: 'generation',
  showChildRing: true,
  highlightDuplicates: true,
  rotation: 0,
  showDates: true,
  yearsOnly: true,
  givenFirst: true,
  firstNameOnly: false,
  invertBottomText: true,
  showStats: true,
};

const VALID_ANGLES = new Set<FanAngleDeg>([90, 180, 270, 360]);
const VALID_SCHEMES = new Set<ColorSchemeId>([
  'generation',
  'branch',
  'sex',
  'surname',
  'birthYear',
  'lifespan',
  'none',
]);

/** Validates and normalizes raw OAKS `SettingsValues` into strongly typed `PluginSettings`. */
export function parseSettings(raw: SettingsValues | undefined): PluginSettings {
  const merged = mergeSettings(DEFAULT_RAW_SETTINGS, raw);
  const g = Number(merged.generations);
  const a = Number(merged.angle) as FanAngleDeg;
  const r = Number(merged.rotation);
  const schemeRaw = String(merged.colorScheme) as ColorSchemeId;

  const normalizedRotation = Number.isFinite(r) ? ((Math.round(r) % 360) + 360) % 360 : 0;

  return {
    maxGenerations: Number.isInteger(g) && g >= MIN_GENERATIONS && g <= MAX_GENERATIONS ? g : 10,
    angleDeg: VALID_ANGLES.has(a) ? a : 360,
    colorScheme: VALID_SCHEMES.has(schemeRaw) ? schemeRaw : 'generation',
    showChildRing: merged.showChildRing !== false,
    highlightDuplicates: merged.highlightDuplicates !== false,
    rotationDeg: normalizedRotation,
    showDates: merged.showDates !== false,
    yearsOnly: merged.yearsOnly !== false,
    givenFirst: merged.givenFirst !== false,
    firstNameOnly: merged.firstNameOnly === true,
    invertBottomText: merged.invertBottomText !== false,
    showStats: merged.showStats !== false,
  };
}

/**
 * Builds the localized OAKS `SettingsSchema`.
 *
 * The first 4 fields are the highest-impact controls promoted to quick-settings bars.
 */
export function buildSettingsSchema(locale: string): SettingsSchema {
  const m = getMessages(locale);
  return {
    sections: [
      {
        id: 'layout',
        title: m.sectionLayout,
        fields: [
          {
            key: 'generations',
            type: 'number',
            label: m.generations,
            min: MIN_GENERATIONS,
            max: MAX_GENERATIONS,
            step: 1,
            default: 10,
          },
          {
            key: 'angle',
            type: 'select',
            label: m.angle,
            default: '360',
            options: [
              { value: '360', label: '360°' },
              { value: '270', label: '270°' },
              { value: '180', label: '180°' },
              { value: '90', label: '90°' },
            ],
          },
          {
            key: 'colorScheme',
            type: 'select',
            label: m.colorScheme,
            default: 'generation',
            options: [
              { value: 'generation', label: m.schemeGeneration },
              { value: 'branch', label: m.schemeBranch },
              { value: 'sex', label: m.schemeSex },
              { value: 'surname', label: m.schemeSurname },
              { value: 'birthYear', label: m.schemeBirthYear },
              { value: 'lifespan', label: m.schemeLifespan },
              { value: 'none', label: m.schemeNone },
            ],
          },
          {
            key: 'showChildRing',
            type: 'boolean',
            label: m.showChildRing,
            default: true,
          },
          {
            key: 'highlightDuplicates',
            type: 'boolean',
            label: m.highlightDuplicates,
            default: true,
          },
          {
            key: 'rotation',
            type: 'number',
            label: m.rotation,
            min: 0,
            max: 345,
            step: 15,
            default: 0,
          },
        ],
      },
      {
        id: 'labels',
        title: m.sectionLabels,
        fields: [
          {
            key: 'showDates',
            type: 'boolean',
            label: m.showDates,
            default: true,
          },
          {
            key: 'yearsOnly',
            type: 'boolean',
            label: m.yearsOnly,
            default: true,
          },
          {
            key: 'givenFirst',
            type: 'boolean',
            label: m.givenFirst,
            default: true,
          },
          {
            key: 'firstNameOnly',
            type: 'boolean',
            label: m.firstNameOnly,
            default: false,
          },
          {
            key: 'invertBottomText',
            type: 'boolean',
            label: m.invertBottomText,
            default: true,
          },
          {
            key: 'showStats',
            type: 'boolean',
            label: m.showStats,
            default: true,
          },
        ],
      },
    ],
  };
}
