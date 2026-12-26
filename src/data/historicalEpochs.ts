/**
 * Authentic Hellenistic astronomical tables, Corinthian & Egyptian calendars,
 * Parapegma star events, Panhellenic Olympiad festivals, and the 51 eclipse-bearing
 * cells of the 223-month Saros cycle (calibrated to Epoch 0 = 12 May 205 BC,
 * following Carman & Evans 2014 / Freeth et al. 2008 & 2014).
 */

export const TROPICAL_YEAR_DAYS = 365.2422;
export const EPOCH_ZERO_ASTRONOMICAL_YEAR = -204.637; // 12 May 205 BC (astronomical year -204)
export const SAROS_YEARS = (223 * 19) / 235; // 18.029787234... tropical years

export interface ZodiacSign {
  index: number;
  greek: string;
  english: string;
  symbol: string;
  startDeg: number;
  parapegmaLetter: string;
}

export const ZODIAC_SIGNS: ZodiacSign[] = [
  { index: 0, greek: 'ΚΡΙΟΣ', english: 'Aries', symbol: '♈', startDeg: 0, parapegmaLetter: 'Α' },
  { index: 1, greek: 'ΤΑΥΡΟΣ', english: 'Taurus', symbol: '♉', startDeg: 30, parapegmaLetter: 'Γ' },
  { index: 2, greek: 'ΔΙΔΥΜΟΙ', english: 'Gemini', symbol: '♊', startDeg: 60, parapegmaLetter: 'Ε' },
  { index: 3, greek: 'ΚΑΡΚΙΝΟΣ', english: 'Cancer', symbol: '♋', startDeg: 90, parapegmaLetter: 'Ζ' },
  { index: 4, greek: 'ΛΕΩΝ', english: 'Leo', symbol: '♌', startDeg: 120, parapegmaLetter: 'Θ' },
  { index: 5, greek: 'ΠΑΡΘΕΝΟΣ', english: 'Virgo', symbol: '♍', startDeg: 150, parapegmaLetter: 'Κ' },
  { index: 6, greek: 'ΖΥΓΟΣ', english: 'Libra', symbol: '♎', startDeg: 180, parapegmaLetter: 'Μ' },
  { index: 7, greek: 'ΣΚΟΡΠΙΟΣ', english: 'Scorpius', symbol: '♏', startDeg: 210, parapegmaLetter: 'Ξ' },
  { index: 8, greek: 'ΤΟΞΟΤΗΣ', english: 'Sagittarius', symbol: '♐', startDeg: 240, parapegmaLetter: 'Π' },
  { index: 9, greek: 'ΑΙΓΟΚΕΡΩΣ', english: 'Capricornus', symbol: '♑', startDeg: 270, parapegmaLetter: 'Σ' },
  { index: 10, greek: 'ΥΔΡΟΧΟΟΣ', english: 'Aquarius', symbol: '♒', startDeg: 300, parapegmaLetter: 'Φ' },
  { index: 11, greek: 'ΙΧΘΥΕΣ', english: 'Pisces', symbol: '♓', startDeg: 330, parapegmaLetter: 'Ω' },
];

export interface EgyptianMonth {
  index: number;
  greek: string;
  name: string;
  days: number;
}

export const EGYPTIAN_MONTHS: EgyptianMonth[] = [
  { index: 0, greek: 'ΘΩΘ', name: 'Thoth', days: 30 },
  { index: 1, greek: 'ΦΑΩΦΙ', name: 'Phaophi', days: 30 },
  { index: 2, greek: 'ΑΘΥΡ', name: 'Athyr', days: 30 },
  { index: 3, greek: 'ΧΟΙΑΚ', name: 'Choiak', days: 30 },
  { index: 4, greek: 'ΤΥΒΙ', name: 'Tybi', days: 30 },
  { index: 5, greek: 'ΜΕΧΕΙΡ', name: 'Mecheir', days: 30 },
  { index: 6, greek: 'ΦΑΜΕΝΩΘ', name: 'Phamenoth', days: 30 },
  { index: 7, greek: 'ΦΑΡΜΟΥΘΙ', name: 'Pharmouthi', days: 30 },
  { index: 8, greek: 'ΠΑΧΩΝ', name: 'Pachon', days: 30 },
  { index: 9, greek: 'ΠΑΥΝΙ', name: 'Payni', days: 30 },
  { index: 10, greek: 'ΕΠΕΙΦΙ', name: 'Epeiph', days: 30 },
  { index: 11, greek: 'ΜΕΣΟΡΗ', name: 'Mesore', days: 30 },
  { index: 12, greek: 'ΕΠΑΓΟΜΕΝΑΙ', name: 'Epagomenal', days: 5 },
];

// 12 Corinthian calendar months verified from Fragment B CT scans (Freeth et al. 2008)
export const CORINTHIAN_MONTHS = [
  { greek: 'ΦΟΙΝΙΚΑΙΟΣ', name: 'Phoinikaios', abbrev: 'ΦΟΙ' },
  { greek: 'ΚΡΑΝΕΙΟΣ', name: 'Kraneios', abbrev: 'ΚΡΑ' },
  { greek: 'ΛΑΝΟΤΡΟΠΙΟΣ', name: 'Lanotropios', abbrev: 'ΛΑΝ' },
  { greek: 'ΜΑΧΑΝΕΥΣ', name: 'Machaneus', abbrev: 'ΜΑΧ' },
  { greek: 'ΔΩΔΕΚΑΤΕΥΣ', name: 'Dodekateus', abbrev: 'ΔΩΔ' },
  { greek: 'ΕΥΚΛΕΙΟΣ', name: 'Eukleios', abbrev: 'ΕΥΚ' },
  { greek: 'ΑΡΤΕΜΙΣΙΟΣ', name: 'Artemisios', abbrev: 'ΑΡΤ' },
  { greek: 'ΨΥΔΡΕΥΣ', name: 'Psydreus', abbrev: 'ΨΥΔ' },
  { greek: 'ΓΑΜΕΙΛΙΟΣ', name: 'Gameilios', abbrev: 'ΓΑΜ' },
  { greek: 'ΑΓΡΙΑΝΙΟΣ', name: 'Agrianios', abbrev: 'ΑΓΡ' },
  { greek: 'ΠΑΝΑΜΟΣ', name: 'Panamos', abbrev: 'ΠΑΝ' },
  { greek: 'ΑΠΕΛΛΑΙΟΣ', name: 'Apellaios', abbrev: 'ΑΠΕ' },
];

// Metonic years (1-indexed) carrying a 13th intercalary month (7 total in 19 years)
export const METONIC_INTERCALARY_YEARS = new Set([3, 6, 8, 11, 14, 17, 19]);

export interface OlympiadQuad {
  yearIndex: number;
  greek: string;
  festivals: string;
  shortLabel: string;
}

export const OLYMPIAD_QUARTERS: OlympiadQuad[] = [
  {
    yearIndex: 0,
    greek: 'ΙΣΘΜΙΑ / ΟΛΥΜΠΙΑ',
    festivals: 'Isthmia & Olympia',
    shortLabel: 'ΟΛΥΜΠΙΑ',
  },
  {
    yearIndex: 1,
    greek: 'ΝΕΜΕΑ / ΝΑΑ',
    festivals: 'Nemea & Naa (Dodona)',
    shortLabel: 'ΝΕΜΕΑ',
  },
  {
    yearIndex: 2,
    greek: 'ΙΣΘΜΙΑ / ΠΥΘΙΑ',
    festivals: 'Isthmia & Pythia (Delphi)',
    shortLabel: 'ΠΥΘΙΑ',
  },
  {
    yearIndex: 3,
    greek: 'ΝΕΜΕΑ / ΑΛΙΕΙΑ',
    festivals: 'Nemea & Halieia (Rhodes)',
    shortLabel: 'ΑΛΙΕΙΑ',
  },
];

export interface ParapegmaEntry {
  letter: string;
  zodiacDeg: number;
  greek: string;
  event: string;
}

export const PARAPEGMA_ENTRIES: ParapegmaEntry[] = [
  { letter: 'Α', zodiacDeg: 5, greek: 'ΚΡΙΟΥ ΕΠΙΤΟΛΗ', event: 'Vernal equinox; evening setting of Pleiades approaches' },
  { letter: 'Β', zodiacDeg: 28, greek: 'ΠΛΕΙΑΔΕΣ ΚΡΥΠΤΟΝΤΑΙ', event: 'Pleiades disappear in evening twilight' },
  { letter: 'Γ', zodiacDeg: 48, greek: 'ΠΛΕΙΑΔΕΣ ΕΠΙΤΕΛΛΟΥΣΙ', event: 'Morning rising of the Pleiades' },
  { letter: 'Δ', zodiacDeg: 66, greek: 'ΥΑΔΕΣ ΕΠΙΤΕΛΛΟΥΣΙ', event: 'Morning rising of the Hyades' },
  { letter: 'Ε', zodiacDeg: 90, greek: 'ΤΡΟΠΑΙ ΘΕΡΙΝΑΙ', event: 'Summer solstice at Cancer 0°' },
  { letter: 'Ζ', zodiacDeg: 118, greek: 'ΚΥΩΝ ΕΠΙΤΕΛΛΕΙ', event: 'Heliacal rising of Sirius (Dog Star)' },
  { letter: 'Θ', zodiacDeg: 145, greek: 'ΛΥΡΑ ΔΥΝΕΙ', event: 'Morning setting of Lyra (Vega)' },
  { letter: 'Κ', zodiacDeg: 168, greek: 'ΑΡΚΤΟΥΡΟΣ ΕΠΙΤΕΛΛΕΙ', event: 'Morning rising of Arcturus; Etesian winds abate' },
  { letter: 'Μ', zodiacDeg: 180, greek: 'ΙΣΗΜΕΡΙΑ ΦΘΙΝΟΠΩΡΙΝΗ', event: 'Autumnal equinox at Libra 0°' },
  { letter: 'Ξ', zodiacDeg: 215, greek: 'ΠΛΕΙΑΔΕΣ ΔΥΝΟΥΣΙ', event: 'Morning setting of the Pleiades; winter sailing hazard' },
  { letter: 'Π', zodiacDeg: 250, greek: 'ΩΡΙΩΝ ΔΥΝΕΙ', event: 'Morning setting of Orion' },
  { letter: 'Σ', zodiacDeg: 270, greek: 'ΤΡΟΠΑΙ ΧΕΙΜΕΡΙΝΑΙ', event: 'Winter solstice at Capricornus 0°' },
  { letter: 'Φ', zodiacDeg: 305, greek: 'ΑΚΥΛΑΣ ΔΥΝΕΙ', event: 'Evening setting of Aquila (Altair)' },
  { letter: 'Ω', zodiacDeg: 338, greek: 'ΑΡΚΤΟΥΡΟΣ ΕΣΠΕΡΙΟΣ', event: 'Evening rising of Arcturus; spring winds return' },
];

export type EclipseType = 'S' | 'L' | 'SL';

export interface SarosGlyph {
  cell: number; // 0..222 (1-indexed display = cell + 1)
  type: EclipseType;
  glyph: string; // Greek Σ (Moon), Η (Sun), ΣΗ (Both)
  baseHour: number; // 0..23 before Exeligmos correction
  note: string;
}

/**
 * 51 eclipse-bearing cells across the 223-month Saros cycle, following the 38 eclipse
 * seasons (5- and 6-month intervals) reconstructed by Freeth et al. (2008, 2014).
 * Cell 0 corresponds to the 12 May 205 BC solar eclipse epoch anchor.
 */
const SAROS_RAW: Array<[number, EclipseType, number, string]> = [
  [0, 'S', 14, 'Epoch anchor: annular/partial solar eclipse (12 May 205 BC)'],
  [5, 'L', 22, 'Total lunar eclipse in descending node season'],
  [6, 'S', 11, 'Partial solar eclipse following lunar syzygy'],
  [11, 'L', 4, 'Partial lunar eclipse near ascending node'],
  [12, 'S', 16, 'Central solar eclipse season'],
  [17, 'L', 2, 'Total lunar eclipse visible across Mediterranean'],
  [23, 'S', 9, 'Solar eclipse at ascending node'],
  [28, 'SL', 19, 'Dual syzygy season: lunar + solar eclipse pair'],
  [29, 'S', 7, 'Solar eclipse near perihelion'],
  [34, 'L', 21, 'Deep umbral lunar eclipse'],
  [35, 'S', 13, 'Partial solar eclipse'],
  [40, 'L', 3, 'Lunar eclipse, Exeligmos hour critical'],
  [46, 'S', 15, 'Solar eclipse in spring eclipse season'],
  [47, 'L', 23, 'Penumbral/partial lunar eclipse'],
  [52, 'S', 8, 'Solar eclipse near descending node'],
  [58, 'L', 20, 'Total lunar eclipse'],
  [59, 'S', 12, 'Partial solar eclipse'],
  [64, 'L', 5, 'Partial lunar eclipse'],
  [69, 'S', 10, 'Solar eclipse (5-month step from prior season)'],
  [70, 'L', 1, 'Lunar eclipse following 5-month node shift'],
  [75, 'S', 17, 'Afternoon solar eclipse'],
  [81, 'L', 22, 'Total lunar eclipse'],
  [82, 'S', 6, 'Early morning solar eclipse'],
  [87, 'SL', 18, 'Dual glyph: lunar & solar eclipses in one month'],
  [93, 'S', 13, 'Noon-hour solar eclipse'],
  [98, 'L', 2, 'Pre-dawn lunar eclipse'],
  [99, 'S', 14, 'Partial solar eclipse'],
  [104, 'L', 20, 'Evening lunar eclipse'],
  [110, 'S', 9, 'Mid-morning solar eclipse'],
  [111, 'L', 4, 'Late-night lunar eclipse'],
  [116, 'S', 16, 'Afternoon solar eclipse'],
  [122, 'L', 23, 'Midnight lunar eclipse'],
  [123, 'S', 7, 'Sunrise solar eclipse'],
  [128, 'L', 19, 'Dusk lunar eclipse'],
  [134, 'S', 12, 'Midday solar eclipse'],
  [139, 'L', 1, 'Night lunar eclipse (5-month jump)'],
  [140, 'S', 15, 'Solar eclipse pair'],
  [145, 'L', 21, 'Total lunar eclipse'],
  [151, 'S', 8, 'Morning solar eclipse'],
  [152, 'L', 3, 'Pre-dawn lunar eclipse'],
  [157, 'SL', 11, 'Dual eclipse season'],
  [163, 'S', 17, 'Late-afternoon solar eclipse'],
  [168, 'L', 22, 'Night total lunar eclipse'],
  [169, 'S', 6, 'Sunrise partial solar eclipse'],
  [174, 'L', 0, 'Midnight lunar eclipse'],
  [180, 'S', 14, 'Afternoon solar eclipse'],
  [185, 'L', 20, 'Evening lunar eclipse'],
  [191, 'S', 10, 'Late-morning solar eclipse'],
  [197, 'L', 4, 'Pre-dawn lunar eclipse'],
  [208, 'S', 15, 'Solar eclipse near Saros closure'],
  [217, 'L', 23, 'Closing lunar eclipse before cycle repeat'],
];

export const SAROS_GLYPHS: SarosGlyph[] = SAROS_RAW.map(([cell, type, baseHour, note]) => ({
  cell,
  type,
  glyph: type === 'S' ? 'Η' : type === 'L' ? 'Σ' : 'ΣΗ',
  baseHour,
  note,
}));

export const SAROS_GLYPH_MAP: Map<number, SarosGlyph> = new Map(
  SAROS_GLYPHS.map((g) => [g.cell, g])
);

export interface HistoricalEpoch {
  id: string;
  label: string;
  dateLabel: string;
  solarYears: number;
  description: string;
  recommendedCamera?: 'hero' | 'front' | 'back' | 'epicyclic';
}

const SYNODIC_YEAR = 19 / 235; // 1 synodic month in tropical years

export const HISTORICAL_EPOCHS: HistoricalEpoch[] = [
  {
    id: 'saros-origin-205bc',
    label: 'Saros Epoch Origin',
    dateLabel: '12 May 205 BC',
    solarYears: 0,
    description: 'Calibrated zero epoch from Carman & Evans (2014). Saros Cell 1 shows solar glyph Η.',
    recommendedCamera: 'back',
  },
  {
    id: 'pydna-168bc',
    label: 'Battle of Pydna Eclipse',
    dateLabel: '21 Jun 168 BC',
    solarYears: 2 * SAROS_YEARS + 11 * SYNODIC_YEAR,
    description: 'Historic total lunar eclipse (Σ) recorded before the Macedonian defeat by Rome.',
    recommendedCamera: 'back',
  },
  {
    id: 'olympiad-150',
    label: '150th Olympic Games',
    dateLabel: 'Summer 180 BC',
    solarYears: 24.0 + 0.15,
    description: 'Olympiad sub-dial pointer aligns cleanly on ΟΛΥΜΠΙΑ (counter-clockwise dial).',
    recommendedCamera: 'back',
  },
  {
    id: 'shipwreck-70bc',
    label: 'Antikythera Shipwreck',
    dateLabel: 'c. 70 BC',
    solarYears: 135.2,
    description: 'Late Hellenistic era when the Rhodian merchant vessel sank north of Crete.',
    recommendedCamera: 'hero',
  },
  {
    id: 'perigee-peak',
    label: 'Lunar Perigee Anomaly Peak',
    dateLabel: 'Max +6.0° Speedup',
    solarYears: 0.019,
    description: 'Shows k1 pin driving k2 radial slot at peak eccentric angular velocity.',
    recommendedCamera: 'epicyclic',
  },
  {
    id: 'planetary-retrograde',
    label: 'Mars Retrograde Loop',
    dateLabel: 'Cosmos Opposition',
    solarYears: 1.07,
    description: 'Mars near opposition showing epicyclic retrograde motion on the Front Cosmos.',
    recommendedCamera: 'front',
  },
];
