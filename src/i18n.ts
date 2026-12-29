/**
 * Localized UI messages for the Descendant Fan Chart plugin (EN, PL).
 */

export type SupportedLocale = 'en' | 'pl';

export interface FanMessages {
  title: string;
  sectionLayout: string;
  sectionLabels: string;
  generations: string;
  angle: string;
  colorScheme: string;
  schemeGeneration: string;
  schemeBranch: string;
  schemeSex: string;
  schemeSurname: string;
  schemeBirthYear: string;
  schemeLifespan: string;
  schemeNone: string;
  showChildRing: string;
  highlightDuplicates: string;
  rotation: string;
  showDates: string;
  yearsOnly: string;
  givenFirst: string;
  firstNameOnly: string;
  invertBottomText: string;
  showStats: string;
  emptyNoRoot: string;
  emptyNotFound: string;
  loadError: string;
  loading: string;
  partialNotice: string;
  dismissNotice: string;
  unnamed: string;
  selectedPersonFallback: string;
  zoomIn: string;
  zoomOut: string;
  zoomFit: string;
  setAsRoot: string;
  rootBadge: string;
  generationLabel: (gen: number) => string;
  descendantsCount: (count: number, plus?: boolean) => string;
  duplicateTag: string;
  moreDescendantsTag: string;
}

function formatNumber(n: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale).format(n);
  } catch {
    return String(n);
  }
}

const EN: FanMessages = {
  title: 'Descendant Fan Chart',
  sectionLayout: 'Fan geometry',
  sectionLabels: 'Labels & display',
  generations: 'Generations',
  angle: 'Fan angle',
  colorScheme: 'Color scheme',
  schemeGeneration: 'Generation',
  schemeBranch: 'Family branch',
  schemeSex: 'Sex',
  schemeSurname: 'Surname',
  schemeBirthYear: 'Birth year',
  schemeLifespan: 'Lifespan',
  schemeNone: 'Monochrome',
  showChildRing: 'Child indicator ring',
  highlightDuplicates: 'Highlight duplicates',
  rotation: 'Rotation (°)',
  showDates: 'Show dates',
  yearsOnly: 'Years only',
  givenFirst: 'Given name first',
  firstNameOnly: 'First name only',
  invertBottomText: 'Invert bottom text',
  showStats: 'Show descendant count',
  emptyNoRoot: 'Select a person to display the descendant fan chart.',
  emptyNotFound: 'The selected person could not be found in this dataset.',
  loadError: 'Failed to load descendants. Please try again.',
  loading: 'Building descendant fan chart…',
  partialNotice: 'Showing a partial set of descendants — some distant branches may be truncated.',
  dismissNotice: 'Dismiss notice',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Selected person',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomFit: 'Fit to view',
  setAsRoot: 'Show chart for this person',
  rootBadge: 'Root person',
  generationLabel: (gen) => (gen === 0 ? 'Root person' : `Generation ${gen}`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'en')}${plus ? '+' : ''}`;
    return count === 1 && !plus ? `${formatted} descendant` : `${formatted} descendants`;
  },
  duplicateTag: 'Duplicate branch',
  moreDescendantsTag: 'Has more descendants',
};

const PL: FanMessages = {
  title: 'Wykres wachlarzowy potomków',
  sectionLayout: 'Geometria wachlarza',
  sectionLabels: 'Etykiety i wygląd',
  generations: 'Pokolenia',
  angle: 'Kąt wachlarza',
  colorScheme: 'Schemat kolorów',
  schemeGeneration: 'Pokolenie',
  schemeBranch: 'Gałąź rodzinna',
  schemeSex: 'Płeć',
  schemeSurname: 'Nazwisko',
  schemeBirthYear: 'Rok urodzenia',
  schemeLifespan: 'Długość życia',
  schemeNone: 'Monochromatyczny',
  showChildRing: 'Pierścień dzieci',
  highlightDuplicates: 'Wyróżnij powtórzenia',
  rotation: 'Obrót (°)',
  showDates: 'Pokaż daty',
  yearsOnly: 'Tylko lata',
  givenFirst: 'Najpierw imię',
  firstNameOnly: 'Tylko pierwsze imię',
  invertBottomText: 'Odwróć dolny tekst',
  showStats: 'Pokaż liczbę potomków',
  emptyNoRoot: 'Wybierz osobę, aby wyświetlić wykres wachlarzowy potomków.',
  emptyNotFound: 'Nie znaleziono wybranej osoby w tym zestawie danych.',
  loadError: 'Nie udało się wczytać potomków. Spróbuj ponownie.',
  loading: 'Generowanie wykresu wachlarzowego…',
  partialNotice:
    'Wyświetlono częściowy zbiór potomków — niektóre dalsze gałęzie mogą być skrócone.',
  dismissNotice: 'Zamknij powiadomienie',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Wybrana osoba',
  zoomIn: 'Powiększ',
  zoomOut: 'Pomniejsz',
  zoomFit: 'Dopasuj',
  setAsRoot: 'Ustaw jako osobę główną',
  rootBadge: 'Osoba główna',
  generationLabel: (gen) => (gen === 0 ? 'Osoba główna' : `Pokolenie ${gen}`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'pl')}${plus ? '+' : ''}`;
    return count === 1 && !plus ? `${formatted} potomek` : `${formatted} potomków`;
  },
  duplicateTag: 'Powtórzona gałąź',
  moreDescendantsTag: 'Ma dalszych potomków',
};

/** Normalizes a BCP-47 locale tag to a supported plugin locale. */
export function resolveLocale(locale: string | undefined): SupportedLocale {
  const normalized = (locale ?? 'en').toLowerCase();
  if (normalized.startsWith('pl')) return 'pl';
  return 'en';
}

/** Returns the localized message bundle for `locale`. */
export function getMessages(locale: string | undefined): FanMessages {
  return resolveLocale(locale) === 'pl' ? PL : EN;
}
