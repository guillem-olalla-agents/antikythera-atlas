/**
 * Converts kinematic MechanismState into museum-grade astronomical readouts:
 * Hellenistic date, Egyptian calendar, Parapegma star event, lunar phase & anomaly,
 * Metonic / Olympiad / Callippic / Saros / Exeligmos dials, active eclipses, and planets.
 */

import {
  CORINTHIAN_MONTHS,
  EGYPTIAN_MONTHS,
  EPOCH_ZERO_ASTRONOMICAL_YEAR,
  OLYMPIAD_QUARTERS,
  PARAPEGMA_ENTRIES,
  SAROS_GLYPH_MAP,
  TROPICAL_YEAR_DAYS,
  ZODIAC_SIGNS,
  type SarosGlyph,
} from '../data/historicalEpochs';
import { TWO_PI, type MechanismState, type PlanetState } from './kinematics';

export interface ZodiacReadout {
  signIndex: number;
  greek: string;
  english: string;
  symbol: string;
  degInSign: number;
  totalDeg: number;
}

export interface EclipseAlert {
  glyph: SarosGlyph;
  cellNumber: number; // 1..223
  correctedHour: number; // 0..23 after Exeligmos correction
  exeligmosOffset: number; // 0 | 8 | 16
  label: string;
}

export interface AstronomicalTelemetry {
  historicalYearLabel: string;
  solarYears: number;
  elapsedDays: number;
  egyptianMonthGreek: string;
  egyptianMonthName: string;
  egyptianDay: number;
  calendarOffsetDays: number;
  sunZodiac: ZodiacReadout;
  moonZodiac: ZodiacReadout;
  moonAnomalyDeg: number;
  moonSpeedPercent: number;
  moonPhasePct: number;
  moonPhaseName: string;
  moonElongationDeg: number;
  parapegma: { letter: string; greek: string; event: string };
  metonicTurn: number; // 1..5
  metonicYear: number; // 1..19
  metonicMonthIndex: number; // 1..235
  corinthianMonthGreek: string;
  corinthianMonthName: string;
  olympiadNumber: number;
  olympiadYear: number; // 1..4
  olympiadGreek: string;
  olympiadFestivals: string;
  callippicQuarter: string; // I..IV
  callippicYear: number; // 1..76
  sarosTurn: number; // 1..4
  sarosCell: number; // 1..223
  exeligmosStep: number; // 0 | 1 | 2
  exeligmosHours: number; // 0 | 8 | 16
  activeEclipse: EclipseAlert | null;
  planets: Array<{
    symbol: string;
    name: string;
    greek: string;
    zodiac: ZodiacReadout;
    isRetrograde: boolean;
  }>;
  rawPlanets: PlanetState[];
}

function posMod(n: number, m: number): number {
  const r = n % m;
  return r < 0 ? r + m : r;
}

function toZodiac(lonRad: number): ZodiacReadout {
  const totalDeg = posMod((lonRad * 180) / Math.PI, 360);
  const signIndex = Math.floor(totalDeg / 30) % 12;
  const sign = ZODIAC_SIGNS[signIndex];
  return {
    signIndex,
    greek: sign.greek,
    english: sign.english,
    symbol: sign.symbol,
    degInSign: totalDeg - signIndex * 30,
    totalDeg,
  };
}

function formatAncientYear(astroYear: number): string {
  const whole = Math.trunc(astroYear);
  if (whole <= 0) {
    return `${1 - whole} BC`;
  }
  return `${whole} AD`;
}

function getMoonPhaseName(elongDeg: number): string {
  if (elongDeg < 18 || elongDeg >= 342) return 'New Moon';
  if (elongDeg < 72) return 'Waxing Crescent';
  if (elongDeg < 108) return 'First Quarter';
  if (elongDeg < 162) return 'Waxing Gibbous';
  if (elongDeg < 198) return 'Full Moon';
  if (elongDeg < 252) return 'Waning Gibbous';
  if (elongDeg < 288) return 'Last Quarter';
  return 'Waning Crescent';
}

function getNearestParapegma(sunDeg: number) {
  let best = PARAPEGMA_ENTRIES[0];
  let bestDist = 999;
  for (const entry of PARAPEGMA_ENTRIES) {
    const d = Math.abs(posMod(sunDeg - entry.zodiacDeg + 180, 360) - 180);
    if (d < bestDist) {
      bestDist = d;
      best = entry;
    }
  }
  return best;
}

export function computeTelemetry(
  state: MechanismState,
  calendarRingOffsetDays = 0
): AstronomicalTelemetry {
  const astroYear = EPOCH_ZERO_ASTRONOMICAL_YEAR + state.solarYears;
  const elapsedDays = state.solarYears * TROPICAL_YEAR_DAYS;

  // Egyptian civil calendar (365 days/year, shifted by manual leap-day ring calibration)
  const dayOf365 = Math.floor(posMod(elapsedDays - calendarRingOffsetDays, 365));
  const egyptianMonthIdx = Math.min(12, Math.floor(dayOf365 / 30));
  const egyptianMonth = EGYPTIAN_MONTHS[egyptianMonthIdx];
  const egyptianDay = dayOf365 < 360 ? (dayOf365 % 30) + 1 : dayOf365 - 359;

  const sunZodiac = toZodiac(state.sunLongitudeRad);
  const moonZodiac = toZodiac(state.moonLongitudeRad);
  const moonElongDeg = posMod((state.moonElongationRad * 180) / Math.PI, 360);
  const moonPhasePct = ((1 - Math.cos(state.moonElongationRad)) / 2) * 100;
  const moonAnomalyDeg = (state.anomalyRad * 180) / Math.PI;
  const moonSpeedPercent = state.lunarSpeedRatio * 100;

  // Metonic 5-turn spiral (235 synodic months in 19 years)
  const metonicCell0 = Math.floor(posMod(state.metonicU * 235, 235));
  const metonicTurn = Math.floor(state.metonicU * 5) + 1;
  const metonicYear = Math.floor((metonicCell0 * 19) / 235) + 1;
  const corinthian = CORINTHIAN_MONTHS[metonicCell0 % 12];

  // Olympiad 4-year cycle (144th Olympiad started summer 204 BC ≈ year +1 from epoch)
  const rawOlympiad = posMod(state.solarYears, 4);
  const olympiadYearIdx = Math.floor(rawOlympiad) % 4;
  const olympiadQuad = OLYMPIAD_QUARTERS[olympiadYearIdx];
  const olympiadNumber = 144 + Math.floor((state.solarYears + 0.001) / 4);

  // Callippic 76-year cycle
  const callippicProgress = posMod(state.solarYears, 76);
  const callippicYear = Math.floor(callippicProgress) + 1;
  const callippicRoman = ['I', 'II', 'III', 'IV'][Math.floor(callippicProgress / 19) % 4];

  // Saros 4-turn spiral (223 synodic months)
  const sarosCell0 = Math.floor(posMod(state.sarosU * 223, 223));
  const sarosTurn = Math.floor(state.sarosU * 4) + 1;

  // Exeligmos triple-Saros hour correction (driven by i1 = 1/12 of g1)
  const exeligmosTurns = state.gearDeltaAngles.i1 / TWO_PI;
  const exeligmosStep = Math.floor(posMod(exeligmosTurns * 3, 3));
  const exeligmosHours = exeligmosStep * 8;

  const glyph = SAROS_GLYPH_MAP.get(sarosCell0);
  const activeEclipse: EclipseAlert | null = glyph
    ? {
        glyph,
        cellNumber: sarosCell0 + 1,
        correctedHour: (glyph.baseHour + exeligmosHours) % 24,
        exeligmosOffset: exeligmosHours,
        label:
          glyph.type === 'S'
            ? 'Solar Eclipse'
            : glyph.type === 'L'
              ? 'Lunar Eclipse'
              : 'Dual Eclipse Season',
      }
    : null;

  const parapegma = getNearestParapegma(sunZodiac.totalDeg);

  return {
    historicalYearLabel: formatAncientYear(astroYear),
    solarYears: state.solarYears,
    elapsedDays,
    egyptianMonthGreek: egyptianMonth.greek,
    egyptianMonthName: egyptianMonth.name,
    egyptianDay,
    calendarOffsetDays: calendarRingOffsetDays,
    sunZodiac,
    moonZodiac,
    moonAnomalyDeg,
    moonSpeedPercent,
    moonPhasePct,
    moonPhaseName: getMoonPhaseName(moonElongDeg),
    moonElongationDeg: moonElongDeg,
    parapegma: {
      letter: parapegma.letter,
      greek: parapegma.greek,
      event: parapegma.event,
    },
    metonicTurn: Math.min(5, Math.max(1, metonicTurn)),
    metonicYear: Math.min(19, Math.max(1, metonicYear)),
    metonicMonthIndex: metonicCell0 + 1,
    corinthianMonthGreek: corinthian.greek,
    corinthianMonthName: corinthian.name,
    olympiadNumber,
    olympiadYear: olympiadYearIdx + 1,
    olympiadGreek: olympiadQuad.greek,
    olympiadFestivals: olympiadQuad.festivals,
    callippicQuarter: callippicRoman,
    callippicYear,
    sarosTurn: Math.min(4, Math.max(1, sarosTurn)),
    sarosCell: sarosCell0 + 1,
    exeligmosStep,
    exeligmosHours,
    activeEclipse,
    planets: state.planets.map((p) => ({
      symbol: p.symbol,
      name: p.name,
      greek: p.greek,
      zodiac: toZodiac(p.longitudeRad),
      isRetrograde: p.isRetrograde,
    })),
    rawPlanets: state.planets,
  };
}
