/**
 * Localized UI messages for the Descendant Fan Chart plugin (15 locales).
 */

export const SUPPORTED_LOCALES = [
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

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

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

function eastSlavicForm(n: number, plus: boolean, one: string, few: string, many: string): string {
  if (plus) return many;
  const mod100 = Math.abs(n) % 100;
  const mod10 = mod100 % 10;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

const BG: FanMessages = {
  title: 'Ветрилообразна диаграма на потомците',
  sectionLayout: 'Геометрия на ветрилото',
  sectionLabels: 'Етикети и изглед',
  generations: 'Поколения',
  angle: 'Ъгъл на ветрилото',
  colorScheme: 'Цветова схема',
  schemeGeneration: 'Поколение',
  schemeBranch: 'Семеен клон',
  schemeSex: 'Пол',
  schemeSurname: 'Фамилия',
  schemeBirthYear: 'Година на раждане',
  schemeLifespan: 'Продължителност на живота',
  schemeNone: 'Монохромна',
  showChildRing: 'Пръстен за деца',
  highlightDuplicates: 'Открояване на повторения',
  rotation: 'Завъртане (°)',
  showDates: 'Показване на дати',
  yearsOnly: 'Само години',
  givenFirst: 'Първо лично име',
  firstNameOnly: 'Само първо име',
  invertBottomText: 'Обръщане на долния текст',
  showStats: 'Брой потомци в центъра',
  emptyNoRoot: 'Изберете човек, за да видите ветрилообразната диаграма на потомците.',
  emptyNotFound: 'Избраният човек не бе намерен в този набор от данни.',
  loadError: 'Неуспешно зареждане на потомците. Моля, опитайте отново.',
  loading: 'Създаване на ветрилообразна диаграма…',
  partialNotice:
    'Показва се частичен набор от потомци — някои далечни клонове може да са съкратени.',
  dismissNotice: 'Затваряне на известието',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Избран човек',
  zoomIn: 'Увеличаване',
  zoomOut: 'Намаляване',
  zoomFit: 'Побиране в изгледа',
  setAsRoot: 'Покажи диаграмата за този човек',
  rootBadge: 'Основен човек',
  generationLabel: (gen) => (gen === 0 ? 'Основен човек' : `Поколение ${gen}`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'bg')}${plus ? '+' : ''}`;
    return count === 1 && !plus ? `${formatted} потомък` : `${formatted} потомци`;
  },
  duplicateTag: 'Повтарящ се клон',
  moreDescendantsTag: 'Има още потомци',
};

const CS: FanMessages = {
  title: 'Vějířový diagram potomků',
  sectionLayout: 'Geometrie vějíře',
  sectionLabels: 'Popisky a zobrazení',
  generations: 'Generace',
  angle: 'Úhel vějíře',
  colorScheme: 'Barevné schéma',
  schemeGeneration: 'Generace',
  schemeBranch: 'Rodinná větev',
  schemeSex: 'Pohlaví',
  schemeSurname: 'Příjmení',
  schemeBirthYear: 'Rok narození',
  schemeLifespan: 'Délka života',
  schemeNone: 'Monochromatické',
  showChildRing: 'Prstenec dětí',
  highlightDuplicates: 'Zvýraznit duplicity',
  rotation: 'Otočení (°)',
  showDates: 'Zobrazit data',
  yearsOnly: 'Pouze roky',
  givenFirst: 'Nejprve křestní jméno',
  firstNameOnly: 'Pouze první jméno',
  invertBottomText: 'Otočit spodní text',
  showStats: 'Zobrazit počet potomků',
  emptyNoRoot: 'Vyberte osobu pro zobrazení vějířového diagramu potomků.',
  emptyNotFound: 'Vybranou osobu se v této sadě dat nepodařilo najít.',
  loadError: 'Nepodařilo se načíst potomky. Zkuste to prosím znovu.',
  loading: 'Vytváření vějířového diagramu…',
  partialNotice: 'Zobrazuje se částečná sada potomků — některé vzdálené větve mohou být zkráceny.',
  dismissNotice: 'Zavřít upozornění',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Vybraná osoba',
  zoomIn: 'Přiblížit',
  zoomOut: 'Oddálit',
  zoomFit: 'Přizpůsobit oknu',
  setAsRoot: 'Zobrazit diagram pro tuto osobu',
  rootBadge: 'Výchozí osoba',
  generationLabel: (gen) => (gen === 0 ? 'Výchozí osoba' : `Generace ${gen}`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'cs')}${plus ? '+' : ''}`;
    if (plus) return `${formatted} potomků`;
    if (count === 1) return `${formatted} potomek`;
    if (count >= 2 && count <= 4) return `${formatted} potomci`;
    return `${formatted} potomků`;
  },
  duplicateTag: 'Opakující se větev',
  moreDescendantsTag: 'Má další potomky',
};

const DE: FanMessages = {
  title: 'Nachkommen-Fächerdiagramm',
  sectionLayout: 'Fächergeometrie',
  sectionLabels: 'Beschriftung & Anzeige',
  generations: 'Generationen',
  angle: 'Fächerwinkel',
  colorScheme: 'Farbschema',
  schemeGeneration: 'Generation',
  schemeBranch: 'Familienzweig',
  schemeSex: 'Geschlecht',
  schemeSurname: 'Nachname',
  schemeBirthYear: 'Geburtsjahr',
  schemeLifespan: 'Lebensdauer',
  schemeNone: 'Monochrom',
  showChildRing: 'Kinderring anzeigen',
  highlightDuplicates: 'Duplikate hervorheben',
  rotation: 'Drehung (°)',
  showDates: 'Daten anzeigen',
  yearsOnly: 'Nur Jahre',
  givenFirst: 'Vorname zuerst',
  firstNameOnly: 'Nur erster Vorname',
  invertBottomText: 'Unteren Text umdrehen',
  showStats: 'Nachkommenzahl anzeigen',
  emptyNoRoot: 'Wählen Sie eine Person aus, um das Nachkommen-Fächerdiagramm anzuzeigen.',
  emptyNotFound: 'Die ausgewählte Person wurde in diesem Datensatz nicht gefunden.',
  loadError: 'Nachkommen konnten nicht geladen werden. Bitte versuchen Sie es erneut.',
  loading: 'Nachkommen-Fächerdiagramm wird erstellt…',
  partialNotice:
    'Es wird ein unvollständiger Ausschnitt der Nachkommen angezeigt — entfernte Zweige können gekürzt sein.',
  dismissNotice: 'Hinweis schließen',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Ausgewählte Person',
  zoomIn: 'Vergrößern',
  zoomOut: 'Verkleinern',
  zoomFit: 'An Ansicht anpassen',
  setAsRoot: 'Diagramm für diese Person anzeigen',
  rootBadge: 'Ausgangsperson',
  generationLabel: (gen) => (gen === 0 ? 'Ausgangsperson' : `Generation ${gen}`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'de')}${plus ? '+' : ''}`;
    return count === 1 && !plus ? `${formatted} Nachkomme` : `${formatted} Nachkommen`;
  },
  duplicateTag: 'Doppelter Zweig',
  moreDescendantsTag: 'Hat weitere Nachkommen',
};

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

const ES: FanMessages = {
  title: 'Gráfico de abanico de descendientes',
  sectionLayout: 'Geometría del abanico',
  sectionLabels: 'Etiquetas y visualización',
  generations: 'Generaciones',
  angle: 'Ángulo del abanico',
  colorScheme: 'Esquema de colores',
  schemeGeneration: 'Generación',
  schemeBranch: 'Rama familiar',
  schemeSex: 'Sexo',
  schemeSurname: 'Apellido',
  schemeBirthYear: 'Año de nacimiento',
  schemeLifespan: 'Longevidad',
  schemeNone: 'Monocromo',
  showChildRing: 'Anillo de hijos',
  highlightDuplicates: 'Resaltar duplicados',
  rotation: 'Rotación (°)',
  showDates: 'Mostrar fechas',
  yearsOnly: 'Solo años',
  givenFirst: 'Nombre primero',
  firstNameOnly: 'Solo primer nombre',
  invertBottomText: 'Invertir texto inferior',
  showStats: 'Mostrar número de descendientes',
  emptyNoRoot: 'Seleccione una persona para mostrar el gráfico de abanico de descendientes.',
  emptyNotFound: 'No se encontró a la persona seleccionada en este conjunto de datos.',
  loadError: 'No se pudieron cargar los descendientes. Inténtelo de nuevo.',
  loading: 'Generando gráfico de abanico…',
  partialNotice:
    'Se muestra un conjunto parcial de descendientes — algunas ramas lejanas pueden estar truncadas.',
  dismissNotice: 'Cerrar aviso',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Persona seleccionada',
  zoomIn: 'Acercar',
  zoomOut: 'Alejar',
  zoomFit: 'Ajustar a la vista',
  setAsRoot: 'Mostrar gráfico para esta persona',
  rootBadge: 'Persona raíz',
  generationLabel: (gen) => (gen === 0 ? 'Persona raíz' : `Generación ${gen}`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'es')}${plus ? '+' : ''}`;
    return count === 1 && !plus ? `${formatted} descendiente` : `${formatted} descendientes`;
  },
  duplicateTag: 'Rama duplicada',
  moreDescendantsTag: 'Tiene más descendientes',
};

const FI: FanMessages = {
  title: 'Jälkeläisten viuhkakaavio',
  sectionLayout: 'Viuhkan geometria',
  sectionLabels: 'Tekstitys ja näkymä',
  generations: 'Sukupolvet',
  angle: 'Viuhkan kulma',
  colorScheme: 'Värimaailma',
  schemeGeneration: 'Sukupolvi',
  schemeBranch: 'Sukuhaara',
  schemeSex: 'Sukupuoli',
  schemeSurname: 'Sukunimi',
  schemeBirthYear: 'Syntymävuosi',
  schemeLifespan: 'Elinikä',
  schemeNone: 'Yksivärinen',
  showChildRing: 'Lapsirengas',
  highlightDuplicates: 'Korosta kaksoiskappaleet',
  rotation: 'Kierto (°)',
  showDates: 'Näytä päivämäärät',
  yearsOnly: 'Vain vuodet',
  givenFirst: 'Etunimi ensin',
  firstNameOnly: 'Vain ensimmäinen etunimi',
  invertBottomText: 'Käännä alaosan teksti',
  showStats: 'Näytä jälkeläisten määrä',
  emptyNoRoot: 'Valitse henkilö nähdäksesi jälkeläisten viuhkakaavion.',
  emptyNotFound: 'Valittua henkilöä ei löytynyt tästä aineistosta.',
  loadError: 'Jälkeläisten lataus epäonnistui. Yritä uudelleen.',
  loading: 'Luodaan viuhkakaaviota…',
  partialNotice:
    'Näytetään osittainen joukko jälkeläisiä — kaukaiset haarat voivat olla katkaistu.',
  dismissNotice: 'Sulje ilmoitus',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Valittu henkilö',
  zoomIn: 'Lähennä',
  zoomOut: 'Loitonna',
  zoomFit: 'Sovita näkymään',
  setAsRoot: 'Näytä kaavio tälle henkilölle',
  rootBadge: 'Lähtöhenkilö',
  generationLabel: (gen) => (gen === 0 ? 'Lähtöhenkilö' : `Sukupolvi ${gen}`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'fi')}${plus ? '+' : ''}`;
    return count === 1 && !plus ? `${formatted} jälkeläinen` : `${formatted} jälkeläistä`;
  },
  duplicateTag: 'Toistuva haara',
  moreDescendantsTag: 'Lisää jälkeläisiä',
};

const FR: FanMessages = {
  title: 'Éventail des descendants',
  sectionLayout: 'Géométrie de l’éventail',
  sectionLabels: 'Étiquettes et affichage',
  generations: 'Générations',
  angle: 'Angle de l’éventail',
  colorScheme: 'Coloration',
  schemeGeneration: 'Génération',
  schemeBranch: 'Branche familiale',
  schemeSex: 'Sexe',
  schemeSurname: 'Patronyme',
  schemeBirthYear: 'Année de naissance',
  schemeLifespan: 'Longévité',
  schemeNone: 'Monochrome',
  showChildRing: 'Anneau d’enfants',
  highlightDuplicates: 'Mettre en valeur les doublons',
  rotation: 'Rotation (°)',
  showDates: 'Afficher les dates',
  yearsOnly: 'Années uniquement',
  givenFirst: 'Prénom puis nom',
  firstNameOnly: 'Premier prénom seul',
  invertBottomText: 'Inverser le texte du bas',
  showStats: 'Afficher le nombre de descendants',
  emptyNoRoot: 'Sélectionnez une personne pour afficher l’éventail des descendants.',
  emptyNotFound: 'La personne sélectionnée est introuvable dans cet ensemble de données.',
  loadError: 'Échec du chargement des descendants. Veuillez réessayer.',
  loading: 'Génération de l’éventail…',
  partialNotice:
    'Affichage d’un ensemble partiel de descendants — certaines branches distantes peuvent être tronquées.',
  dismissNotice: 'Fermer l’avis',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Personne sélectionnée',
  zoomIn: 'Zoomer',
  zoomOut: 'Dézoomer',
  zoomFit: 'Ajuster à la vue',
  setAsRoot: 'Afficher le graphique pour cette personne',
  rootBadge: 'Personne souche',
  generationLabel: (gen) => (gen === 0 ? 'Personne souche' : `Génération ${gen}`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'fr')}${plus ? '+' : ''}`;
    return count === 1 && !plus ? `${formatted} descendant` : `${formatted} descendants`;
  },
  duplicateTag: 'Branche en double',
  moreDescendantsTag: 'A d’autres descendants',
};

const HU: FanMessages = {
  title: 'Leszármazotti legyeződiagram',
  sectionLayout: 'Legyező geometriája',
  sectionLabels: 'Feliratok és megjelenítés',
  generations: 'Generációk',
  angle: 'Legyező szöge',
  colorScheme: 'Színséma',
  schemeGeneration: 'Generáció',
  schemeBranch: 'Családi ág',
  schemeSex: 'Nem',
  schemeSurname: 'Vezetéknév',
  schemeBirthYear: 'Születési év',
  schemeLifespan: 'Élettartam',
  schemeNone: 'Monokróm',
  showChildRing: 'Gyermekjelző gyűrű',
  highlightDuplicates: 'Ismétlődések kiemelése',
  rotation: 'Elforgatás (°)',
  showDates: 'Dátumok megjelenítése',
  yearsOnly: 'Csak évek',
  givenFirst: 'Keresztnév elöl',
  firstNameOnly: 'Csak első keresztnév',
  invertBottomText: 'Alsó szöveg megfordítása',
  showStats: 'Leszármazottak száma',
  emptyNoRoot: 'Válasszon egy személyt a leszármazotti legyeződiagram megjelenítéséhez.',
  emptyNotFound: 'A kiválasztott személy nem található ebben az adatkészletben.',
  loadError: 'A leszármazottak betöltése sikertelen. Kérjük, próbálja újra.',
  loading: 'Legyeződiagram létrehozása…',
  partialNotice:
    'A leszármazottak részleges halmaza látható — egyes távoli ágak csonkoltak lehetnek.',
  dismissNotice: 'Értesítés bezárása',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Kiválasztott személy',
  zoomIn: 'Nagyítás',
  zoomOut: 'Kicsinyítés',
  zoomFit: 'Nézetbe illesztés',
  setAsRoot: 'Diagram megjelenítése ehhez a személyhez',
  rootBadge: 'Kiinduló személy',
  generationLabel: (gen) => (gen === 0 ? 'Kiinduló személy' : `${gen}. generáció`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'hu')}${plus ? '+' : ''}`;
    return `${formatted} leszármazott`;
  },
  duplicateTag: 'Ismétlődő ág',
  moreDescendantsTag: 'További leszármazottai vannak',
};

const IT: FanMessages = {
  title: 'Grafico a ventaglio dei discendenti',
  sectionLayout: 'Geometria del ventaglio',
  sectionLabels: 'Etichette e visualizzazione',
  generations: 'Generazioni',
  angle: 'Angolo del ventaglio',
  colorScheme: 'Schema colori',
  schemeGeneration: 'Generazione',
  schemeBranch: 'Ramo familiare',
  schemeSex: 'Sesso',
  schemeSurname: 'Cognome',
  schemeBirthYear: 'Anno di nascita',
  schemeLifespan: 'Longevità',
  schemeNone: 'Monocromatico',
  showChildRing: 'Anello dei figli',
  highlightDuplicates: 'Evidenzia duplicati',
  rotation: 'Rotazione (°)',
  showDates: 'Mostra date',
  yearsOnly: 'Solo anni',
  givenFirst: 'Nome prima del cognome',
  firstNameOnly: 'Solo primo nome',
  invertBottomText: 'Inverti testo inferiore',
  showStats: 'Mostra numero discendenti',
  emptyNoRoot: 'Seleziona una persona per visualizzare il grafico a ventaglio dei discendenti.',
  emptyNotFound: 'La persona selezionata non è stata trovata in questo set di dati.',
  loadError: 'Impossibile caricare i discendenti. Riprova.',
  loading: 'Creazione del grafico a ventaglio…',
  partialNotice:
    'Visualizzazione parziale dei discendenti — alcuni rami lontani potrebbero essere troncati.',
  dismissNotice: 'Chiudi avviso',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Persona selezionata',
  zoomIn: 'Ingrandisci',
  zoomOut: 'Riduci',
  zoomFit: 'Adatta alla vista',
  setAsRoot: 'Mostra grafico per questa persona',
  rootBadge: 'Persona principale',
  generationLabel: (gen) => (gen === 0 ? 'Persona principale' : `Generazione ${gen}`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'it')}${plus ? '+' : ''}`;
    return count === 1 && !plus ? `${formatted} discendente` : `${formatted} discendenti`;
  },
  duplicateTag: 'Ramo duplicato',
  moreDescendantsTag: 'Ha altri discendenti',
};

const NL: FanMessages = {
  title: 'Nakomelingenwaaierdiagram',
  sectionLayout: 'Waaiergeometrie',
  sectionLabels: 'Labels en weergave',
  generations: 'Generaties',
  angle: 'Waaierhoek',
  colorScheme: 'Kleurenschema',
  schemeGeneration: 'Generatie',
  schemeBranch: 'Familietak',
  schemeSex: 'Geslacht',
  schemeSurname: 'Achternaam',
  schemeBirthYear: 'Geboortejaar',
  schemeLifespan: 'Levensduur',
  schemeNone: 'Monochroom',
  showChildRing: 'Kinderring',
  highlightDuplicates: 'Duplicaten markeren',
  rotation: 'Rotatie (°)',
  showDates: 'Datums tonen',
  yearsOnly: 'Alleen jaren',
  givenFirst: 'Voornaam eerst',
  firstNameOnly: 'Alleen eerste voornaam',
  invertBottomText: 'Onderste tekst omkeren',
  showStats: 'Aantal nakomelingen tonen',
  emptyNoRoot: 'Selecteer een persoon om het nakomelingenwaaierdiagram weer te geven.',
  emptyNotFound: 'De geselecteerde persoon is niet gevonden in deze gegevensset.',
  loadError: 'Laden van nakomelingen mislukt. Probeer het opnieuw.',
  loading: 'Waaierdiagram opbouwen…',
  partialNotice:
    'Er wordt een gedeeltelijke set nakomelingen getoond — verre takken kunnen zijn afgekapt.',
  dismissNotice: 'Melding sluiten',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Geselecteerde persoon',
  zoomIn: 'Inzoomen',
  zoomOut: 'Uitzoomen',
  zoomFit: 'Passend maken',
  setAsRoot: 'Diagram voor deze persoon tonen',
  rootBadge: 'Hoofdpersoon',
  generationLabel: (gen) => (gen === 0 ? 'Hoofdpersoon' : `Generatie ${gen}`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'nl')}${plus ? '+' : ''}`;
    return count === 1 && !plus ? `${formatted} nakomeling` : `${formatted} nakomelingen`;
  },
  duplicateTag: 'Dubbele tak',
  moreDescendantsTag: 'Heeft meer nakomelingen',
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

const PT: FanMessages = {
  title: 'Gráfico em leque de descendentes',
  sectionLayout: 'Geometria do leque',
  sectionLabels: 'Etiquetas e visualização',
  generations: 'Gerações',
  angle: 'Ângulo do leque',
  colorScheme: 'Esquema de cores',
  schemeGeneration: 'Geração',
  schemeBranch: 'Ramo familiar',
  schemeSex: 'Sexo',
  schemeSurname: 'Apelido',
  schemeBirthYear: 'Ano de nascimento',
  schemeLifespan: 'Longevidade',
  schemeNone: 'Monocromático',
  showChildRing: 'Anel de filhos',
  highlightDuplicates: 'Destacar duplicados',
  rotation: 'Rotação (°)',
  showDates: 'Mostrar datas',
  yearsOnly: 'Apenas anos',
  givenFirst: 'Nome próprio primeiro',
  firstNameOnly: 'Apenas primeiro nome',
  invertBottomText: 'Inverter texto inferior',
  showStats: 'Mostrar número de descendentes',
  emptyNoRoot: 'Selecione uma pessoa para exibir o gráfico em leque de descendentes.',
  emptyNotFound: 'A pessoa selecionada não foi encontrada neste conjunto de dados.',
  loadError: 'Falha ao carregar descendentes. Tente novamente.',
  loading: 'A construir gráfico em leque…',
  partialNotice:
    'A exibir um conjunto parcial de descendentes — alguns ramos distantes podem estar truncados.',
  dismissNotice: 'Dispensar aviso',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Pessoa selecionada',
  zoomIn: 'Ampliar',
  zoomOut: 'Reduzir',
  zoomFit: 'Ajustar à vista',
  setAsRoot: 'Mostrar gráfico para esta pessoa',
  rootBadge: 'Pessoa principal',
  generationLabel: (gen) => (gen === 0 ? 'Pessoa principal' : `Geração ${gen}`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'pt')}${plus ? '+' : ''}`;
    return count === 1 && !plus ? `${formatted} descendente` : `${formatted} descendentes`;
  },
  duplicateTag: 'Ramo duplicado',
  moreDescendantsTag: 'Tem mais descendentes',
};

const RU: FanMessages = {
  title: 'Веерная диаграмма потомков',
  sectionLayout: 'Геометрия веера',
  sectionLabels: 'Подписи и отображение',
  generations: 'Поколения',
  angle: 'Угол веера',
  colorScheme: 'Цветовая схема',
  schemeGeneration: 'Поколение',
  schemeBranch: 'Семейная ветвь',
  schemeSex: 'Пол',
  schemeSurname: 'Фамилия',
  schemeBirthYear: 'Год рождения',
  schemeLifespan: 'Продолжительность жизни',
  schemeNone: 'Монохромная',
  showChildRing: 'Кольцо детей',
  highlightDuplicates: 'Выделять повторы',
  rotation: 'Поворот (°)',
  showDates: 'Показывать даты',
  yearsOnly: 'Только годы',
  givenFirst: 'Сначала имя',
  firstNameOnly: 'Только первое имя',
  invertBottomText: 'Переворачивать нижний текст',
  showStats: 'Показывать число потомков',
  emptyNoRoot: 'Выберите человека, чтобы отобразить веерную диаграмму потомков.',
  emptyNotFound: 'Выбранный человек не найден в этом наборе данных.',
  loadError: 'Не удалось загрузить потомков. Попробуйте снова.',
  loading: 'Построение веерной диаграммы…',
  partialNotice: 'Показан неполный набор потомков — некоторые дальние ветви могут быть обрезаны.',
  dismissNotice: 'Скрыть уведомление',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Выбранный человек',
  zoomIn: 'Увеличить',
  zoomOut: 'Уменьшить',
  zoomFit: 'По размеру окна',
  setAsRoot: 'Показать диаграмму для этого человека',
  rootBadge: 'Исходный человек',
  generationLabel: (gen) => (gen === 0 ? 'Исходный человек' : `Поколение ${gen}`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'ru')}${plus ? '+' : ''}`;
    return `${formatted} ${eastSlavicForm(count, plus, 'потомок', 'потомка', 'потомков')}`;
  },
  duplicateTag: 'Повторяющаяся ветвь',
  moreDescendantsTag: 'Есть ещё потомки',
};

const SV: FanMessages = {
  title: 'Solfjädersdiagram för ättlingar',
  sectionLayout: 'Solfjäderns geometri',
  sectionLabels: 'Etiketter och visning',
  generations: 'Generationer',
  angle: 'Solfjädervinkel',
  colorScheme: 'Färgschema',
  schemeGeneration: 'Generation',
  schemeBranch: 'Släktgren',
  schemeSex: 'Kön',
  schemeSurname: 'Efternamn',
  schemeBirthYear: 'Födelseår',
  schemeLifespan: 'Livslängd',
  schemeNone: 'Monokrom',
  showChildRing: 'Barnindikatorring',
  highlightDuplicates: 'Markera dubbletter',
  rotation: 'Rotation (°)',
  showDates: 'Visa datum',
  yearsOnly: 'Endast årtal',
  givenFirst: 'Förnamn först',
  firstNameOnly: 'Endast första förnamnet',
  invertBottomText: 'Vänd nedre text',
  showStats: 'Visa antal ättlingar',
  emptyNoRoot: 'Välj en person för att visa solfjädersdiagrammet för ättlingar.',
  emptyNotFound: 'Den valda personen hittades inte i den här datamängden.',
  loadError: 'Det gick inte att läsa in ättlingar. Försök igen.',
  loading: 'Bygger solfjädersdiagram…',
  partialNotice: 'Visar en delmängd av ättlingar — vissa avlägsna grenar kan vara avkortade.',
  dismissNotice: 'Stäng meddelande',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Vald person',
  zoomIn: 'Zooma in',
  zoomOut: 'Zooma ut',
  zoomFit: 'Anpassa till vy',
  setAsRoot: 'Visa diagram för den här personen',
  rootBadge: 'Huvudperson',
  generationLabel: (gen) => (gen === 0 ? 'Huvudperson' : `Generation ${gen}`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'sv')}${plus ? '+' : ''}`;
    return count === 1 && !plus ? `${formatted} ättling` : `${formatted} ättlingar`;
  },
  duplicateTag: 'Upprepad gren',
  moreDescendantsTag: 'Har fler ättlingar',
};

const UK: FanMessages = {
  title: 'Віялова діаграма нащадків',
  sectionLayout: 'Геометрія віяла',
  sectionLabels: 'Підписи та відображення',
  generations: 'Покоління',
  angle: 'Кут віяла',
  colorScheme: 'Колірна схема',
  schemeGeneration: 'Покоління',
  schemeBranch: 'Родинна гілка',
  schemeSex: 'Стать',
  schemeSurname: 'Прізвище',
  schemeBirthYear: 'Рік народження',
  schemeLifespan: 'Тривалість життя',
  schemeNone: 'Монохромна',
  showChildRing: 'Кільце дітей',
  highlightDuplicates: 'Виділяти повтори',
  rotation: 'Поворот (°)',
  showDates: 'Показувати дати',
  yearsOnly: 'Лише роки',
  givenFirst: 'Спочатку ім’я',
  firstNameOnly: 'Лише перше ім’я',
  invertBottomText: 'Перевертати нижній текст',
  showStats: 'Показувати кількість нащадків',
  emptyNoRoot: 'Виберіть особу, щоб відобразити віялову діаграму нащадків.',
  emptyNotFound: 'Вибрану особу не знайдено в цьому наборі даних.',
  loadError: 'Не вдалося завантажити нащадків. Спробуйте ще раз.',
  loading: 'Побудова віялової діаграми…',
  partialNotice: 'Показано частковий набір нащадків — деякі віддалені гілки можуть бути скорочені.',
  dismissNotice: 'Закрити сповіщення',
  unnamed: 'N.N.',
  selectedPersonFallback: 'Вибрана особа',
  zoomIn: 'Збільшити',
  zoomOut: 'Зменшити',
  zoomFit: 'Вмістити у вікно',
  setAsRoot: 'Показати діаграму для цієї особи',
  rootBadge: 'Основна особа',
  generationLabel: (gen) => (gen === 0 ? 'Основна особа' : `Покоління ${gen}`),
  descendantsCount: (count, plus = false) => {
    const formatted = `${formatNumber(count, 'uk')}${plus ? '+' : ''}`;
    return `${formatted} ${eastSlavicForm(count, plus, 'нащадок', 'нащадки', 'нащадків')}`;
  },
  duplicateTag: 'Повторювана гілка',
  moreDescendantsTag: 'Має ще нащадків',
};

export const LOCALES: Record<SupportedLocale, FanMessages> = {
  bg: BG,
  cs: CS,
  de: DE,
  en: EN,
  es: ES,
  fi: FI,
  fr: FR,
  hu: HU,
  it: IT,
  nl: NL,
  pl: PL,
  pt: PT,
  ru: RU,
  sv: SV,
  uk: UK,
};

/** Normalizes a BCP-47 or POSIX locale tag to a supported plugin locale (falling back to `'en'`). */
export function resolveLocale(locale: string | undefined): SupportedLocale {
  if (!locale) return 'en';
  const base = locale
    .trim()
    .toLowerCase()
    .split(/[-_.@]/)[0];
  if (base && Object.prototype.hasOwnProperty.call(LOCALES, base)) {
    return base as SupportedLocale;
  }
  return 'en';
}

/** Returns the localized message bundle for `locale`. */
export function getMessages(locale: string | undefined): FanMessages {
  return LOCALES[resolveLocale(locale)];
}
