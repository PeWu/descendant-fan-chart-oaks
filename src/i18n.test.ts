import { describe, expect, it } from 'vitest';
import { getMessages, LOCALES, resolveLocale, SUPPORTED_LOCALES } from './i18n.js';
import { buildSettingsSchema } from './settings.js';

const EXPECTED_LOCALES = [
  'bg',
  'cs',
  'de',
  'en',
  'es',
  'fi',
  'fr',
  'hu',
  'it',
  'nl',
  'pl',
  'pt',
  'ru',
  'sv',
  'uk',
] as const;

describe('i18n', () => {
  it('supports all 15 expected locales', () => {
    expect([...SUPPORTED_LOCALES]).toEqual([...EXPECTED_LOCALES]);
    expect(Object.keys(LOCALES).sort()).toEqual([...EXPECTED_LOCALES]);
  });

  it('resolves exact, regional, POSIX, and fallback locale tags', () => {
    for (const locale of EXPECTED_LOCALES) {
      expect(resolveLocale(locale)).toBe(locale);
      expect(getMessages(locale)).toBe(LOCALES[locale]);
    }

    expect(resolveLocale('fr-FR')).toBe('fr');
    expect(resolveLocale('pt_BR')).toBe('pt');
    expect(resolveLocale('uk_UA.UTF-8')).toBe('uk');
    expect(resolveLocale('de_DE@euro')).toBe('de');
    expect(resolveLocale('  PL-pl  ')).toBe('pl');
    expect(resolveLocale('zh-CN')).toBe('en');
    expect(resolveLocale('')).toBe('en');
    expect(resolveLocale(undefined)).toBe('en');
    expect(resolveLocale('toString')).toBe('en');
    expect(resolveLocale('__proto__')).toBe('en');
    expect(getMessages('ja-JP')).toBe(LOCALES.en);
  });

  it('has exact key, type, non-empty value, and pluralization parity across locales', () => {
    const en = LOCALES.en;
    const enKeys = Object.keys(en).sort();

    for (const locale of SUPPORTED_LOCALES) {
      const m = LOCALES[locale];
      expect(Object.keys(m).sort()).toEqual(enKeys);

      for (const key of enKeys as (keyof typeof en)[]) {
        expect(typeof m[key]).toBe(typeof en[key]);
        if (typeof en[key] === 'string') {
          expect((m[key] as string).trim().length, `${locale}.${key}`).toBeGreaterThan(0);
        }
      }

      for (const gen of [0, 1, 4]) {
        const label = m.generationLabel(gen);
        expect(label.trim().length, `${locale}.generationLabel(${gen})`).toBeGreaterThan(0);
        if (gen > 0) expect(label).toContain(String(gen));
      }

      for (const [count, plus] of [
        [0, false],
        [1, false],
        [2, false],
        [5, false],
        [12, true],
      ] as const) {
        const label = m.descendantsCount(count, plus);
        expect(label.trim().length, `${locale}.descendantsCount(${count})`).toBeGreaterThan(0);
        if (plus) expect(label).toContain('+');
      }

      if (locale !== 'en') {
        expect(m.title).not.toBe(en.title);
        expect(m.emptyNoRoot).not.toBe(en.emptyNoRoot);
        expect(m.loadError).not.toBe(en.loadError);
      }

      const schema = buildSettingsSchema(locale);
      expect(schema.sections).toHaveLength(2);
      for (const section of schema.sections) {
        expect(section.title.trim().length).toBeGreaterThan(0);
        for (const field of section.fields) {
          expect(field.label.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });
});
