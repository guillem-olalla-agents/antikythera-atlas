/**
 * Pure deterministic mechanical kinematics solver for the Antikythera Mechanism.
 *
 * Right-handed 3D sign convention around +Z (pointing toward the Front Face viewer):
 *   - Looking at the Front Face (+Z -> -Z): NEGATIVE rotation is CLOCKWISE.
 *   - Looking at the Back Face  (-Z -> +Z): POSITIVE rotation is CLOCKWISE.
 *
 * Verified gear-mesh sign parity starting at b1 = b2 = -2*pi*t (CW on Front):
 *   - b0 (Moon ptr, 6 meshes):  -(254/19)*2*pi*t + anomaly  -> CW on Front
 *   - n1 (Metonic, 3 meshes):   +(5/19)*2*pi*t              -> CW on Back
 *   - o1 (Olympiad, 4 meshes):  -(1/4)*2*pi*t               -> CCW on Back (Freeth 2008!)
 *   - q1 (Callippic, 5 meshes): +(1/76)*2*pi*t              -> CW on Back
 *   - e3 (Carrier, 3 meshes):   +(477/4237)*2*pi*t          -> Same sign as e5!
 *   - g1 (Saros, 5 meshes):     +(940/4237)*2*pi*t          -> CW on Back
 *   - i1 (Exeligmos, 7 meshes): +(235/12711)*2*pi*t         -> CW on Back
 */

import { EPICYCLIC, GEAR_PHASES, GEAR_SPECS, SPIRAL_SPECS } from '../data/gearLayout';

export const TWO_PI = Math.PI * 2;

export interface PlanetState {
  id: 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn';
  symbol: string;
  name: string;
  greek: string;
  isInferior: boolean;
  /** Geocentric ecliptic longitude in radians, advancing positively [0, 2pi) */
  longitudeRad: number;
  /** Rotation angle around +Z for the Front Face indicator (-longitudeRad) */
  frontAngleZ: number;
  /** Deferent circle center angle (for 3D orbital arm rendering) */
  deferentAngleRad: number;
  /** Epicycle local angle */
  epicycleAngleRad: number;
  epicycleRatio: number;
  /** True when apparent geocentric longitude moves backwards against Zodiac */
  isRetrograde: boolean;
  /** Approximate angular rate in rad/year */
  rateRadPerYr: number;
}

export interface MechanismState {
  solarYears: number;
  /** Per-gear rotation around its local axis (including static tooth phase offset) */
  gearAngles: Record<string, number>;
  /** Pure kinematic delta rotation (excluding static mesh phase) */
  gearDeltaAngles: Record<string, number>;
  /** Local k1 & k2 rotation inside the rotating e3 turntable carrier frame */
  k1LocalAngle: number;
  k2LocalAngle: number;
  /** Pure smooth pin-and-slot anomaly offset in radians */
  anomalyRad: number;
  /** Instantaneous lunar angular velocity divided by mean sidereal speed */
  lunarSpeedRatio: number;
  /** Mean Sun longitude (rad, advancing CW on Front Dial) */
  sunLongitudeRad: number;
  /** True anomalistic Moon longitude (rad, advancing CW on Front Dial) */
  moonLongitudeRad: number;
  /** Synodic elongation ψ = λ_moon - λ_sun (0 = New, π = Full) */
  moonElongationRad: number;
  /** Retrograde lunar ascending node longitude (rad, CCW on Front Dial) */
  nodeLongitudeRad: number;
  /** Continuous Metonic 5-turn spiral progress [0, 1) */
  metonicU: number;
  /** Continuous Saros 4-turn spiral progress [0, 1) */
  sarosU: number;
  /** Sliding pointer radial distances on back dials (cm) */
  metonicPointerRadius: number;
  sarosPointerRadius: number;
  /** Front Cosmos Freeth 2021 planets */
  planets: PlanetState[];
  /** Exact input crank shaft angle around +X */
  crankAngleX: number;
}

function wrapTwoPi(angle: number): number {
  const m = angle % TWO_PI;
  return m < 0 ? m + TWO_PI : m;
}

function wrapUnit(u: number): number {
  const m = u % 1;
  return m < 0 ? m + 1 : m;
}

/**
 * Exact continuous pin-and-slot angular transfer function.
 * k1 carries a pin at radius rPin; k2 is pivoted at +eOffset along e3's local X axis.
 * Returns deltaPhi = angle(k2) - angle(k1) with zero branch-cut jumps.
 */
export function solvePinAndSlot(thetaK1: number): {
  deltaPhi: number;
  thetaK2: number;
  pinX: number;
  pinY: number;
  dDeltaDTheta: number;
} {
  const R = EPICYCLIC.rPin;
  const e = EPICYCLIC.eOffset;
  const sinT = Math.sin(thetaK1);
  const cosT = Math.cos(thetaK1);

  const deltaPhi = Math.atan2(e * sinT, R - e * cosT);
  const thetaK2 = thetaK1 + deltaPhi;

  // Exact analytical derivative d(deltaPhi)/d(thetaK1)
  const denom = R * R - 2 * R * e * cosT + e * e;
  const dDeltaDTheta = (R * e * cosT - e * e) / denom;

  return {
    deltaPhi,
    thetaK2,
    pinX: EPICYCLIC.rEK + R * cosT,
    pinY: R * sinT,
    dDeltaDTheta,
  };
}

interface PlanetDef {
  id: PlanetState['id'];
  symbol: string;
  name: string;
  greek: string;
  isInferior: boolean;
  rate: number; // inferior: synodic rate; superior: sidereal rate
  rho: number; // epicycle / deferent ratio
}

// Freeth et al. (2021) Scientific Reports epicyclic period relations
const PLANET_DEFS: PlanetDef[] = [
  { id: 'mercury', symbol: '☿', name: 'Mercury', greek: 'ΕΡΜΗΣ', isInferior: true, rate: 145 / 46, rho: 0.387 },
  { id: 'venus', symbol: '♀', name: 'Venus', greek: 'ΑΦΡΟΔΙΤΗ', isInferior: true, rate: 289 / 462, rho: 0.723 },
  { id: 'mars', symbol: '♂', name: 'Mars', greek: 'ΑΡΗΣ', isInferior: false, rate: 42 / 79, rho: 0.656 },
  { id: 'jupiter', symbol: '♃', name: 'Jupiter', greek: 'ΖΕΥΣ', isInferior: false, rate: 6 / 71, rho: 0.192 },
  { id: 'saturn', symbol: '♄', name: 'Saturn', greek: 'ΚΡΟΝΟΣ', isInferior: false, rate: 15 / 442, rho: 0.105 },
];

function computePlanetLongitude(def: PlanetDef, t: number): {
  lon: number;
  defAngle: number;
  epiAngle: number;
} {
  const sunLon = TWO_PI * t;
  if (def.isInferior) {
    const epi = TWO_PI * def.rate * t;
    const lon = sunLon + Math.atan2(def.rho * Math.sin(epi), 1 + def.rho * Math.cos(epi));
    return { lon, defAngle: sunLon, epiAngle: epi };
  }
  const defAngle = TWO_PI * def.rate * t;
  const epi = sunLon - defAngle;
  const lon = defAngle + Math.atan2(def.rho * Math.sin(epi), 1 + def.rho * Math.cos(epi));
  return { lon, defAngle, epiAngle: epi };
}

export function computeMechanismState(solarYears: number): MechanismState {
  const t = solarYears;
  const base = TWO_PI * t;

  // Primary drive (CW looking at Front Face)
  const b1 = -base;
  const b2 = b1;
  const a1 = (223 / 48) * base;

  // Lunar sidereal train (64/38 * 48/24 * 127/32 = 254/19)
  const c1 = -b2 * (64 / 38);
  const c2 = c1;
  const d1 = -c2 * (48 / 24);
  const d2 = d1;
  const e2 = -d2 * (127 / 32); // +(254/19) * base
  const e5 = e2;

  // Calendar / Metonic / Olympiad / Callippic train
  const l1 = -b2 * (64 / 38);
  const l2 = l1;
  const m1 = -l2 * (53 / 96);
  const m2 = m1;
  const m3 = m1;
  const n1 = -m2 * (15 / 53); // +(5/19) * base -> CW on Back Face!
  const n2 = n1;
  const n3 = n1;
  const o1 = -n2 * (57 / 60); // -(1/4) * base -> CCW on Back Face!
  const p1 = -n3 * (15 / 60);
  const p2 = p1;
  const q1 = -p2 * (12 / 60); // +(1/76) * base -> CW on Back Face!

  // Apsidal precession & Saros / Exeligmos train
  const e3 = -m3 * (27 / 223); // +(477/4237) * base -> same sign as e5!
  const e4 = e3;
  const f1 = -e4 * (188 / 53);
  const f2 = f1;
  const g1 = -f2 * (30 / 54); // +(940/4237) * base -> CW on Back Face!
  const g2 = g1;
  const h1 = -g2 * (20 / 60);
  const h2 = h1;
  const i1 = -h2 * (15 / 60); // +(235/12711) * base -> CW on Back Face!

  // Pin-and-slot epicyclic stage mounted on rotating carrier e3
  const thetaRelIn = e5 - e3; // +(56165/4237) * base (anomalistic month!)
  const k1Rel = -thetaRelIn;
  const pin = solvePinAndSlot(k1Rel);
  const k2Rel = pin.thetaK2;
  const e6Rel = -k2Rel; // thetaRelIn - deltaPhi
  const e6 = e3 + e6Rel; // e5 - deltaPhi
  const e1 = e6;
  const b0 = -e1; // -(254/19) * base + deltaPhi -> CW on Front Face!

  // Instantaneous lunar speed ratio relative to mean sidereal speed
  const anomRateRatio = (56165 / 4237) / (254 / 19);
  const lunarSpeedRatio = 1 + pin.dDeltaDTheta * anomRateRatio;

  const gearDeltaAngles: Record<string, number> = {
    a1,
    b1,
    b2,
    c1,
    c2,
    d1,
    d2,
    e2,
    e5,
    k1: k1Rel,
    k2: k2Rel,
    e6,
    e1,
    b0,
    l1,
    l2,
    m1,
    m2,
    m3,
    n1,
    n2,
    n3,
    o1,
    p1,
    p2,
    q1,
    e3,
    e4,
    f1,
    f2,
    g1,
    g2,
    h1,
    h2,
    i1,
  };

  const gearAngles: Record<string, number> = {};
  for (const spec of GEAR_SPECS) {
    gearAngles[spec.id] = (gearDeltaAngles[spec.id] ?? 0) + (GEAR_PHASES[spec.id] ?? 0);
  }

  // Astronomical longitudes (positive advancing with time)
  const sunLongitudeRad = wrapTwoPi(-b1);
  const moonLongitudeRad = wrapTwoPi(-b0);
  const moonElongationRad = wrapTwoPi(moonLongitudeRad - sunLongitudeRad);
  // Lunar nodal regression: 18.618 yr retrograde cycle (CCW on Front Face)
  const nodeLongitudeRad = wrapTwoPi(-base / 18.618);

  // Back spiral positions (normalized 0..1 across full spiral turns)
  const metonicU = wrapUnit(n1 / (SPIRAL_SPECS.metonic.turns * TWO_PI));
  const sarosU = wrapUnit(g1 / (SPIRAL_SPECS.saros.turns * TWO_PI));

  const metonicPointerRadius =
    SPIRAL_SPECS.metonic.rInner +
    (SPIRAL_SPECS.metonic.rOuter - SPIRAL_SPECS.metonic.rInner) * metonicU;
  const sarosPointerRadius =
    SPIRAL_SPECS.saros.rInner +
    (SPIRAL_SPECS.saros.rOuter - SPIRAL_SPECS.saros.rInner) * sarosU;

  // Front Cosmos planets (numerical centered derivative for exact retrograde detection)
  const dt = 1e-4;
  const planets: PlanetState[] = PLANET_DEFS.map((def) => {
    const cur = computePlanetLongitude(def, t);
    const prev = computePlanetLongitude(def, t - dt);
    const next = computePlanetLongitude(def, t + dt);
    const rate = (next.lon - prev.lon) / (2 * dt);
    return {
      id: def.id,
      symbol: def.symbol,
      name: def.name,
      greek: def.greek,
      isInferior: def.isInferior,
      longitudeRad: wrapTwoPi(cur.lon),
      frontAngleZ: -cur.lon,
      deferentAngleRad: cur.defAngle,
      epicycleAngleRad: cur.epiAngle,
      epicycleRatio: def.rho,
      isRetrograde: rate < 0,
      rateRadPerYr: rate,
    };
  });

  return {
    solarYears,
    gearAngles,
    gearDeltaAngles,
    k1LocalAngle: k1Rel + (GEAR_PHASES.k1 ?? 0),
    k2LocalAngle: k2Rel + (GEAR_PHASES.k2 ?? 0),
    anomalyRad: pin.deltaPhi,
    lunarSpeedRatio,
    sunLongitudeRad,
    moonLongitudeRad,
    moonElongationRad,
    nodeLongitudeRad,
    metonicU,
    sarosU,
    metonicPointerRadius,
    sarosPointerRadius,
    planets,
    crankAngleX: a1,
  };
}

/** Symbolic rational turn rates per tropical year for scientific dossier display */
export const EXACT_GEAR_RATIOS: Record<string, string> = {
  a1: '+223/48 turns/yr (input)',
  b1: '-1/1 turns/yr (solar)',
  b2: '-1/1 turns/yr (drive)',
  c1: '+32/19 turns/yr',
  c2: '+32/19 turns/yr',
  d1: '-64/19 turns/yr',
  d2: '-64/19 turns/yr',
  e2: '+254/19 turns/yr (sidereal)',
  e5: '+254/19 turns/yr (epicyclic in)',
  k1: '-56165/4237 rel/yr',
  k2: '-56165/4237 + Δφ(t)',
  e6: '+254/19 - Δφ(t)',
  e1: '+254/19 - Δφ(t)',
  b0: '-254/19 + Δφ(t) (Moon ptr)',
  l1: '+32/19 turns/yr',
  l2: '+32/19 turns/yr',
  m1: '-53/57 turns/yr',
  m2: '-53/57 turns/yr',
  m3: '-53/57 turns/yr',
  n1: '+5/19 turns/yr (5 turns / 19 yr)',
  n2: '+5/19 turns/yr',
  n3: '+5/19 turns/yr',
  o1: '-1/4 turns/yr (4 yr CCW)',
  p1: '-5/76 turns/yr',
  p2: '-5/76 turns/yr',
  q1: '+1/76 turns/yr (Callippic)',
  e3: '+477/4237 turns/yr (apogee)',
  e4: '+477/4237 turns/yr',
  f1: '-2232/4237 turns/yr',
  f2: '-2232/4237 turns/yr',
  g1: '+940/4237 turns/yr (4t / 223m)',
  g2: '+940/4237 turns/yr',
  h1: '-940/12711 turns/yr',
  h2: '-940/12711 turns/yr',
  i1: '+235/12711 turns/yr (3 Saros)',
};
