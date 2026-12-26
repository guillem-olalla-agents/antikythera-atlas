/**
 * Exact 3D mechanical layout of the Antikythera Mechanism.
 *
 * Units: 1 scene unit = 1 cm (10 mm).
 * Coordinate frame:
 *   +Z = Front Face (Zodiac, Calendar Ring, Planetary Cosmos, Sun & Moon pointers)
 *   -Z = Back Face (Metonic 5-turn spiral, Olympiad, Callippic, Saros 4-turn spiral, Exeligmos)
 *   +X = Right side (Hand Crank & Input Crown Gear a1)
 */

export type AxisId =
  | 'B'
  | 'C'
  | 'D'
  | 'E'
  | 'F'
  | 'G'
  | 'H'
  | 'I'
  | 'L'
  | 'M'
  | 'N'
  | 'O'
  | 'P'
  | 'Q';

export interface Vec2 {
  x: number;
  y: number;
}

export interface GearSpec {
  id: string;
  axis: AxisId | 'K1_CARRIER' | 'K2_CARRIER' | 'A1_INPUT';
  teeth: number;
  module: number;
  z: number;
  thickness: number;
  spokes: number;
  isCrown?: boolean;
  isCarrier?: boolean;
  isSlottedPin?: boolean;
  hasDrivePin?: boolean;
  trainColor: number;
  boreRadius: number;
  explodeZ: number;
  explodeX?: number;
}

export interface MeshPair {
  driver: string;
  driven: string;
  module: number;
}

export function circleIntersect(
  p1: Vec2,
  r1: number,
  p2: Vec2,
  r2: number,
  side: 1 | -1
): Vec2 {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const d = Math.hypot(dx, dy);
  if (d > r1 + r2 || d < Math.abs(r1 - r2) || d === 0) {
    throw new Error(
      `Invalid circle intersection: d=${d.toFixed(4)}, r1=${r1.toFixed(4)}, r2=${r2.toFixed(4)}`
    );
  }
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const xm = p1.x + (a * dx) / d;
  const ym = p1.y + (a * dy) / d;
  return {
    x: xm - (dy * h * side) / d,
    y: ym + (dx * h * side) / d,
  };
}

/**
 * Shared Archimedes spiral geometry for engraved back dials AND sliding pointers.
 * u in [0, 1] maps linearly from inner start to outer end across `turns` full revolutions.
 * Looking at the Back Face from -Z toward +Z, increasing u goes clockwise (positive +Z angle).
 */
export function spiralPoint(
  u: number,
  turns: number,
  rInner: number,
  rOuter: number,
  startAngleRad = Math.PI / 2
): { r: number; angle: number; x: number; y: number } {
  const clampedU = Math.max(0, Math.min(1, u));
  const r = rInner + (rOuter - rInner) * clampedU;
  const angle = startAngleRad + clampedU * turns * Math.PI * 2;
  return {
    r,
    angle,
    x: r * Math.cos(angle),
    y: r * Math.sin(angle),
  };
}

// Physical casing & plate constants (cm)
export const CASING_INNER = {
  halfW: 8.2,
  halfH: 15.7,
  halfD: 3.2,
};

export const CASING_OUTER = {
  width: 18.6,
  height: 33.6,
  depth: 9.4,
};

export const Z_PLANES = {
  frontDoor: 4.55,
  frontDial: 2.9,
  cosmosTop: 2.25,
  mainPlate: 0.0,
  backDial: -3.22,
  backDoor: -4.65,
};

// Epicyclic pin-and-slot constants on carrier e3 (cm)
export const EPICYCLIC = {
  rEK: 0.046 * 50, // 2.300 cm center distance from E to k1
  rPin: 1.1, // pin radius on k1
  eOffset: 0.115, // 1.15 mm eccentricity between k1 and k2 axes
  slotInner: 0.85,
  slotOuter: 1.36,
  slotHalfWidth: 0.075,
};

// Exact spiral dimensions in cm (must match textures.ts and sliding pointers)
export const SPIRAL_SPECS = {
  metonic: {
    turns: 5,
    totalCells: 235,
    rInner: 2.95,
    rOuter: 5.55,
    startAngle: Math.PI / 2,
  },
  saros: {
    turns: 4,
    totalCells: 223,
    rInner: 2.95,
    rOuter: 5.45,
    startAngle: Math.PI / 2,
  },
};

// Solve all 14 rear/main arbor centers via exact circle-circle intersection
function computeAxes(): Record<AxisId, Vec2> {
  const B: Vec2 = { x: 0, y: 0 };
  const N: Vec2 = { x: 0, y: 6.6 };
  const G: Vec2 = { x: 0, y: -6.6 };
  const E: Vec2 = { x: 0, y: -32 * 0.056 };

  const M = circleIntersect(E, (0.048 * (223 + 27)) / 2, N, (0.072 * (15 + 53)) / 2, -1);
  // side = -1 keeps L on +X opposite C on -X, ensuring large non-meshing clearance
  const L = circleIntersect(B, (0.052 * (64 + 38)) / 2, M, (0.052 * (53 + 96)) / 2, -1);

  const angC = (-150 * Math.PI) / 180;
  const dBC = (0.052 * (64 + 38)) / 2;
  const C: Vec2 = { x: dBC * Math.cos(angC), y: dBC * Math.sin(angC) };
  const D = circleIntersect(C, (0.052 * (48 + 24)) / 2, E, (0.046 * (127 + 32)) / 2, -1);

  const angO = (145 * Math.PI) / 180;
  const dNO = (0.048 * (57 + 60)) / 2;
  const O: Vec2 = { x: N.x + dNO * Math.cos(angO), y: N.y + dNO * Math.sin(angO) };

  const angQ = (35 * Math.PI) / 180;
  const Q: Vec2 = { x: N.x + 2.8 * Math.cos(angQ), y: N.y + 2.8 * Math.sin(angQ) };
  const P = circleIntersect(N, (0.042 * (15 + 60)) / 2, Q, (0.042 * (12 + 60)) / 2, 1);

  const F = circleIntersect(E, (0.044 * (188 + 53)) / 2, G, (0.044 * (30 + 54)) / 2, 1);

  const angI = (-140 * Math.PI) / 180;
  const I: Vec2 = { x: G.x + 2.75 * Math.cos(angI), y: G.y + 2.75 * Math.sin(angI) };
  const H = circleIntersect(G, (0.042 * (20 + 60)) / 2, I, (0.042 * (15 + 60)) / 2, -1);

  return { B, C, D, E, F, G, H, I, L, M, N, O, P, Q };
}

export const AXES: Record<AxisId, Vec2> = computeAxes();

// Train scientific colors (used in X-Ray mode & subtle bronze differentiation)
export const TRAIN_COLORS = {
  drive: 0xe6b450,
  lunar: 0x4ecdc4,
  epicyclic: 0x38a3f1,
  calendar: 0x52c47b,
  eclipse: 0xe87a4a,
  cosmos: 0xb185db,
};

export const GEAR_SPECS: GearSpec[] = [
  // Primary drive (front of main plate)
  {
    id: 'a1',
    axis: 'A1_INPUT',
    teeth: 48,
    module: 0.042,
    z: 1.63,
    thickness: 0.22,
    spokes: 0,
    isCrown: true,
    trainColor: TRAIN_COLORS.drive,
    boreRadius: 0.22,
    explodeZ: 2.2,
    explodeX: 3.4,
  },
  {
    id: 'b1',
    axis: 'B',
    teeth: 223,
    module: 0.058,
    z: 0.62,
    thickness: 0.22,
    spokes: 4,
    trainColor: TRAIN_COLORS.drive,
    boreRadius: 0.45,
    explodeZ: 2.2,
  },
  // Layer 1 (-0.36)
  {
    id: 'b2',
    axis: 'B',
    teeth: 64,
    module: 0.052,
    z: -0.36,
    thickness: 0.18,
    spokes: 4,
    trainColor: TRAIN_COLORS.drive,
    boreRadius: 0.36,
    explodeZ: -1.4,
  },
  {
    id: 'c1',
    axis: 'C',
    teeth: 38,
    module: 0.052,
    z: -0.36,
    thickness: 0.18,
    spokes: 0,
    trainColor: TRAIN_COLORS.lunar,
    boreRadius: 0.18,
    explodeZ: -1.4,
  },
  {
    id: 'l1',
    axis: 'L',
    teeth: 38,
    module: 0.052,
    z: -0.36,
    thickness: 0.18,
    spokes: 0,
    trainColor: TRAIN_COLORS.calendar,
    boreRadius: 0.18,
    explodeZ: -1.4,
  },
  // Layer 2 (-0.64)
  {
    id: 'c2',
    axis: 'C',
    teeth: 48,
    module: 0.052,
    z: -0.64,
    thickness: 0.18,
    spokes: 0,
    trainColor: TRAIN_COLORS.lunar,
    boreRadius: 0.18,
    explodeZ: -2.4,
  },
  {
    id: 'd1',
    axis: 'D',
    teeth: 24,
    module: 0.052,
    z: -0.64,
    thickness: 0.18,
    spokes: 0,
    trainColor: TRAIN_COLORS.lunar,
    boreRadius: 0.16,
    explodeZ: -2.4,
  },
  {
    id: 'l2',
    axis: 'L',
    teeth: 53,
    module: 0.052,
    z: -0.64,
    thickness: 0.18,
    spokes: 4,
    trainColor: TRAIN_COLORS.calendar,
    boreRadius: 0.18,
    explodeZ: -2.4,
  },
  {
    id: 'm1',
    axis: 'M',
    teeth: 96,
    module: 0.052,
    z: -0.64,
    thickness: 0.18,
    spokes: 4,
    trainColor: TRAIN_COLORS.calendar,
    boreRadius: 0.22,
    explodeZ: -2.4,
  },
  // Layer 3 (-0.92)
  {
    id: 'd2',
    axis: 'D',
    teeth: 127,
    module: 0.046,
    z: -0.92,
    thickness: 0.18,
    spokes: 4,
    trainColor: TRAIN_COLORS.lunar,
    boreRadius: 0.22,
    explodeZ: -3.4,
  },
  {
    id: 'e2',
    axis: 'E',
    teeth: 32,
    module: 0.046,
    z: -0.92,
    thickness: 0.18,
    spokes: 0,
    trainColor: TRAIN_COLORS.lunar,
    boreRadius: 0.22,
    explodeZ: -3.4,
  },
  {
    id: 'm2',
    axis: 'M',
    teeth: 15,
    module: 0.072,
    z: -0.92,
    thickness: 0.18,
    spokes: 0,
    trainColor: TRAIN_COLORS.calendar,
    boreRadius: 0.16,
    explodeZ: -3.4,
  },
  {
    id: 'n1',
    axis: 'N',
    teeth: 53,
    module: 0.072,
    z: -0.92,
    thickness: 0.18,
    spokes: 4,
    trainColor: TRAIN_COLORS.calendar,
    boreRadius: 0.22,
    explodeZ: -3.4,
  },
  // Layer 4 (-1.20)
  {
    id: 'b0',
    axis: 'B',
    teeth: 32,
    module: 0.056,
    z: -1.2,
    thickness: 0.18,
    spokes: 0,
    trainColor: TRAIN_COLORS.epicyclic,
    boreRadius: 0.26,
    explodeZ: -4.4,
  },
  {
    id: 'e1',
    axis: 'E',
    teeth: 32,
    module: 0.056,
    z: -1.2,
    thickness: 0.18,
    spokes: 0,
    trainColor: TRAIN_COLORS.epicyclic,
    boreRadius: 0.2,
    explodeZ: -4.4,
  },
  {
    id: 'n2',
    axis: 'N',
    teeth: 57,
    module: 0.048,
    z: -1.2,
    thickness: 0.18,
    spokes: 4,
    trainColor: TRAIN_COLORS.calendar,
    boreRadius: 0.22,
    explodeZ: -4.4,
  },
  {
    id: 'o1',
    axis: 'O',
    teeth: 60,
    module: 0.048,
    z: -1.2,
    thickness: 0.18,
    spokes: 4,
    trainColor: TRAIN_COLORS.calendar,
    boreRadius: 0.18,
    explodeZ: -4.4,
  },
  // Layer 5 (-1.48)
  {
    id: 'm3',
    axis: 'M',
    teeth: 27,
    module: 0.048,
    z: -1.48,
    thickness: 0.18,
    spokes: 0,
    trainColor: TRAIN_COLORS.eclipse,
    boreRadius: 0.16,
    explodeZ: -5.4,
  },
  {
    id: 'e3',
    axis: 'E',
    teeth: 223,
    module: 0.048,
    z: -1.48,
    thickness: 0.2,
    spokes: 4,
    isCarrier: true,
    trainColor: TRAIN_COLORS.epicyclic,
    boreRadius: 0.24,
    explodeZ: -5.4,
  },
  {
    id: 'n3',
    axis: 'N',
    teeth: 15,
    module: 0.042,
    z: -1.48,
    thickness: 0.18,
    spokes: 0,
    trainColor: TRAIN_COLORS.calendar,
    boreRadius: 0.15,
    explodeZ: -5.4,
  },
  {
    id: 'p1',
    axis: 'P',
    teeth: 60,
    module: 0.042,
    z: -1.48,
    thickness: 0.18,
    spokes: 4,
    trainColor: TRAIN_COLORS.calendar,
    boreRadius: 0.16,
    explodeZ: -5.4,
  },
  // Layer 6 (-1.74)
  {
    id: 'e5',
    axis: 'E',
    teeth: 50,
    module: 0.046,
    z: -1.74,
    thickness: 0.16,
    spokes: 0,
    trainColor: TRAIN_COLORS.epicyclic,
    boreRadius: 0.2,
    explodeZ: -6.4,
  },
  {
    id: 'k1',
    axis: 'K1_CARRIER',
    teeth: 50,
    module: 0.046,
    z: -1.74,
    thickness: 0.16,
    spokes: 0,
    hasDrivePin: true,
    trainColor: TRAIN_COLORS.epicyclic,
    boreRadius: 0.15,
    explodeZ: -6.4,
  },
  {
    id: 'p2',
    axis: 'P',
    teeth: 12,
    module: 0.042,
    z: -1.74,
    thickness: 0.16,
    spokes: 0,
    trainColor: TRAIN_COLORS.calendar,
    boreRadius: 0.12,
    explodeZ: -6.4,
  },
  {
    id: 'q1',
    axis: 'Q',
    teeth: 60,
    module: 0.042,
    z: -1.74,
    thickness: 0.16,
    spokes: 4,
    trainColor: TRAIN_COLORS.calendar,
    boreRadius: 0.16,
    explodeZ: -6.4,
  },
  // Layer 7 (-1.98)
  {
    id: 'k2',
    axis: 'K2_CARRIER',
    teeth: 50,
    module: 0.046,
    z: -1.98,
    thickness: 0.16,
    spokes: 0,
    isSlottedPin: true,
    trainColor: TRAIN_COLORS.epicyclic,
    boreRadius: 0.15,
    explodeZ: -7.4,
  },
  {
    id: 'e6',
    axis: 'E',
    teeth: 50,
    module: 0.046,
    z: -1.98,
    thickness: 0.16,
    spokes: 0,
    trainColor: TRAIN_COLORS.epicyclic,
    boreRadius: 0.2,
    explodeZ: -7.4,
  },
  // Layer 8 (-2.24)
  {
    id: 'e4',
    axis: 'E',
    teeth: 188,
    module: 0.044,
    z: -2.24,
    thickness: 0.18,
    spokes: 4,
    trainColor: TRAIN_COLORS.eclipse,
    boreRadius: 0.22,
    explodeZ: -8.4,
  },
  {
    id: 'f1',
    axis: 'F',
    teeth: 53,
    module: 0.044,
    z: -2.24,
    thickness: 0.18,
    spokes: 4,
    trainColor: TRAIN_COLORS.eclipse,
    boreRadius: 0.16,
    explodeZ: -8.4,
  },
  // Layer 9 (-2.50)
  {
    id: 'f2',
    axis: 'F',
    teeth: 30,
    module: 0.044,
    z: -2.5,
    thickness: 0.16,
    spokes: 0,
    trainColor: TRAIN_COLORS.eclipse,
    boreRadius: 0.15,
    explodeZ: -9.3,
  },
  {
    id: 'g1',
    axis: 'G',
    teeth: 54,
    module: 0.044,
    z: -2.5,
    thickness: 0.16,
    spokes: 4,
    trainColor: TRAIN_COLORS.eclipse,
    boreRadius: 0.18,
    explodeZ: -9.3,
  },
  // Layer 10 (-2.74)
  {
    id: 'g2',
    axis: 'G',
    teeth: 20,
    module: 0.042,
    z: -2.74,
    thickness: 0.16,
    spokes: 0,
    trainColor: TRAIN_COLORS.eclipse,
    boreRadius: 0.15,
    explodeZ: -10.2,
  },
  {
    id: 'h1',
    axis: 'H',
    teeth: 60,
    module: 0.042,
    z: -2.74,
    thickness: 0.16,
    spokes: 4,
    trainColor: TRAIN_COLORS.eclipse,
    boreRadius: 0.16,
    explodeZ: -10.2,
  },
  // Layer 11 (-2.96)
  {
    id: 'h2',
    axis: 'H',
    teeth: 15,
    module: 0.042,
    z: -2.96,
    thickness: 0.15,
    spokes: 0,
    trainColor: TRAIN_COLORS.eclipse,
    boreRadius: 0.14,
    explodeZ: -11.0,
  },
  {
    id: 'i1',
    axis: 'I',
    teeth: 60,
    module: 0.042,
    z: -2.96,
    thickness: 0.15,
    spokes: 4,
    trainColor: TRAIN_COLORS.eclipse,
    boreRadius: 0.16,
    explodeZ: -11.0,
  },
];

export const GEAR_BY_ID: Record<string, GearSpec> = Object.fromEntries(
  GEAR_SPECS.map((g) => [g.id, g])
);

export const REAR_MESH_PAIRS: MeshPair[] = [
  { driver: 'b2', driven: 'c1', module: 0.052 },
  { driver: 'b2', driven: 'l1', module: 0.052 },
  { driver: 'c2', driven: 'd1', module: 0.052 },
  { driver: 'l2', driven: 'm1', module: 0.052 },
  { driver: 'd2', driven: 'e2', module: 0.046 },
  { driver: 'm2', driven: 'n1', module: 0.072 },
  { driver: 'e1', driven: 'b0', module: 0.056 },
  { driver: 'n2', driven: 'o1', module: 0.048 },
  { driver: 'm3', driven: 'e3', module: 0.048 },
  { driver: 'n3', driven: 'p1', module: 0.042 },
  { driver: 'p2', driven: 'q1', module: 0.042 },
  { driver: 'e4', driven: 'f1', module: 0.044 },
  { driver: 'f2', driven: 'g1', module: 0.044 },
  { driver: 'g2', driven: 'h1', module: 0.042 },
  { driver: 'h2', driven: 'i1', module: 0.042 },
];

export function getGearWorldXY(spec: GearSpec): Vec2 | null {
  if (spec.axis === 'K1_CARRIER' || spec.axis === 'K2_CARRIER' || spec.axis === 'A1_INPUT') {
    return null;
  }
  return AXES[spec.axis];
}

/**
 * Computes static angular phase offsets (rad) so mating gear teeth sit squarely
 * inside opposing tooth valleys at t = 0.
 */
export function computeGearPhaseOffsets(): Record<string, number> {
  const phase: Record<string, number> = {
    b1: 0,
    b2: 0,
  };

  const solveMesh = (driverId: string, drivenId: string) => {
    const g1 = GEAR_BY_ID[driverId];
    const g2 = GEAR_BY_ID[drivenId];
    const p1 = getGearWorldXY(g1)!;
    const p2 = getGearWorldXY(g2)!;
    const alpha = Math.atan2(p2.y - p1.y, p2.x - p1.x);
    const phi1 = phase[driverId] ?? 0;
    phase[drivenId] = alpha + Math.PI + Math.PI / g2.teeth - (g1.teeth / g2.teeth) * (phi1 - alpha);
  };

  // Lunar train
  solveMesh('b2', 'c1');
  phase.c2 = phase.c1;
  solveMesh('c2', 'd1');
  phase.d2 = phase.d1;
  solveMesh('d2', 'e2');

  // Epicyclic branch on carrier e3 (lock k1 pin & k2 slot on +X at zero phase!)
  phase.k1 = 0;
  phase.k2 = 0;
  phase.e5 = Math.PI / 50;
  phase.e6 = Math.PI / 50;
  phase.e1 = phase.e6;
  solveMesh('e1', 'b0');

  // Calendar / Metonic / Olympiad / Callippic train
  solveMesh('b2', 'l1');
  phase.l2 = phase.l1;
  solveMesh('l2', 'm1');
  phase.m2 = phase.m1;
  phase.m3 = phase.m1;
  solveMesh('m2', 'n1');
  phase.n2 = phase.n1;
  phase.n3 = phase.n1;
  solveMesh('n2', 'o1');
  solveMesh('n3', 'p1');
  phase.p2 = phase.p1;
  solveMesh('p2', 'q1');

  // Saros / Exeligmos train
  solveMesh('m3', 'e3');
  phase.e4 = phase.e3;
  solveMesh('e4', 'f1');
  phase.f2 = phase.f1;
  solveMesh('f2', 'g1');
  phase.g2 = phase.g1;
  solveMesh('g2', 'h1');
  phase.h2 = phase.h1;
  solveMesh('h2', 'i1');

  return phase;
}

export const GEAR_PHASES: Record<string, number> = computeGearPhaseOffsets();
