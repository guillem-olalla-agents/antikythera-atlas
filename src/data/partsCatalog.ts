/**
 * Complete scientific catalog of all 56 individually selectable and scannable
 * 3D components of the Antikythera Mechanism, organized into 8 subsystems.
 */

import { GEAR_BY_ID } from './gearLayout';
import { EXACT_GEAR_RATIOS } from '../simulation/kinematics';

export type SubsystemId =
  | 'frame'
  | 'drive'
  | 'lunar'
  | 'epicyclic'
  | 'calendar'
  | 'eclipse'
  | 'front-dials'
  | 'back-dials';

export type PreservationStatus =
  | 'Fragment A'
  | 'Fragment B'
  | 'Fragment C'
  | 'Fragment D'
  | 'Reconstructed (Freeth 2008)'
  | 'Reconstructed (Freeth 2021)';

export interface PartDefinition {
  id: string;
  code: string;
  name: string;
  greekLabel: string;
  subsystem: SubsystemId;
  preservation: PreservationStatus;
  teeth?: number;
  moduleMm?: number;
  pitchDiameterMm?: number;
  thicknessMm: number;
  exactRatioStr: string;
  meshingInputs: string[];
  meshingOutputs: string[];
  mechanicalFunction: string;
  astronomicalPurpose: string;
  evidenceNotes: string;
  explodeOffset: [number, number, number];
}

export const SUBSYSTEM_LABELS: Record<SubsystemId, { label: string; color: string }> = {
  frame: { label: 'Frame', color: '#9aa5b4' },
  drive: { label: 'Drive', color: '#e6b450' },
  lunar: { label: 'Lunar', color: '#4ecdc4' },
  epicyclic: { label: 'Epicyclic', color: '#38a3f1' },
  calendar: { label: 'Calendar', color: '#52c47b' },
  eclipse: { label: 'Eclipse', color: '#e87a4a' },
  'front-dials': { label: 'Front Dials', color: '#b185db' },
  'back-dials': { label: 'Back Dials', color: '#d4a359' },
};

const GEAR_PRESERVATION: Record<string, PreservationStatus> = {
  a1: 'Fragment A',
  b1: 'Fragment A',
  b2: 'Fragment A',
  c1: 'Fragment A',
  c2: 'Fragment A',
  d1: 'Fragment A',
  d2: 'Fragment A',
  e2: 'Fragment A',
  e3: 'Fragment A',
  e5: 'Fragment A',
  k1: 'Fragment A',
  k2: 'Fragment A',
  e6: 'Reconstructed (Freeth 2008)',
  e1: 'Fragment A',
  b0: 'Fragment A',
  l1: 'Fragment A',
  l2: 'Fragment A',
  m1: 'Fragment A',
  m2: 'Reconstructed (Freeth 2008)',
  n1: 'Fragment B',
  n2: 'Reconstructed (Freeth 2008)',
  o1: 'Fragment B',
  n3: 'Reconstructed (Freeth 2008)',
  p1: 'Reconstructed (Freeth 2008)',
  p2: 'Reconstructed (Freeth 2008)',
  q1: 'Reconstructed (Freeth 2008)',
  m3: 'Reconstructed (Freeth 2008)',
  e4: 'Fragment A',
  f1: 'Fragment A',
  f2: 'Reconstructed (Freeth 2008)',
  g1: 'Fragment A',
  g2: 'Reconstructed (Freeth 2008)',
  h1: 'Reconstructed (Freeth 2008)',
  h2: 'Reconstructed (Freeth 2008)',
  i1: 'Fragment D',
};

function gearMeta(id: string) {
  const g = GEAR_BY_ID[id];
  const preservation: PreservationStatus = GEAR_PRESERVATION[id] ?? 'Reconstructed (Freeth 2008)';
  if (!g) {
    return {
      preservation,
      teeth: undefined,
      moduleMm: undefined,
      pitchDiameterMm: undefined,
      thicknessMm: 2.0,
    };
  }
  return {
    preservation,
    teeth: g.teeth,
    moduleMm: Number((g.module * 10).toFixed(2)),
    pitchDiameterMm: Number((g.teeth * g.module * 10).toFixed(1)),
    thicknessMm: Number((g.thickness * 10).toFixed(1)),
  };
}

export const PARTS_CATALOG: PartDefinition[] = [
  // --- 1. FRAME & CASING (5) ---
  {
    id: 'wooden-case',
    code: 'CS',
    name: 'Cedar Wooden Casing',
    greekLabel: 'ΠΛΑΙΣΙΟΝ',
    subsystem: 'frame',
    preservation: 'Fragment C',
    thicknessMm: 10.0,
    exactRatioStr: 'Stationary housing',
    meshingInputs: [],
    meshingOutputs: ['main-plate', 'front-door', 'back-door'],
    mechanicalFunction:
      'Mitered Mediterranean cedar box (approx. 33.6 × 18.6 × 9.4 cm) fitted with bronze corner brackets and a brass bushing supporting the right-hand input shaft.',
    astronomicalPurpose:
      'Protects the delicate bronze gear trains from salt air, dust, and shock while presenting dual display faces like a portable astronomical codex.',
    evidenceNotes:
      'Mineralized wood residues and bronze framing flanges survive around Fragment A and C; reconstructed as a shoebox-sized portable instrument.',
    explodeOffset: [0, 0, -0.5],
  },
  {
    id: 'front-door',
    code: 'FD',
    name: 'Hinged Front Door Plate',
    greekLabel: 'ΘΥΡΑ ΕΜΠΡΟΣΘΙΑ',
    subsystem: 'frame',
    preservation: 'Fragment C',
    thicknessMm: 8.0,
    exactRatioStr: 'Hinged cover',
    meshingInputs: ['wooden-case'],
    meshingOutputs: [],
    mechanicalFunction:
      'Pivots open on bronze pin hinges along the left casing edge to reveal the Zodiac, Egyptian Calendar, and planetary Cosmos display.',
    astronomicalPurpose:
      'Bears inscribed Greek text describing the construction and synodic planetary periods visible on the front face.',
    evidenceNotes:
      'Thin bronze door inscriptions preserved in Fragments C and smaller fragments decoded by 2005 X-ray CT scans (Freeth et al. 2006, 2021).',
    explodeOffset: [0, 0, 14.5],
  },
  {
    id: 'back-door',
    code: 'BD',
    name: 'Hinged Back Door Plate',
    greekLabel: 'ΘΥΡΑ ΟΠΙΣΘΙΑ',
    subsystem: 'frame',
    preservation: 'Fragment B',
    thicknessMm: 8.0,
    exactRatioStr: 'Hinged cover',
    meshingInputs: ['wooden-case'],
    meshingOutputs: [],
    mechanicalFunction:
      'Covers and protects the rear spiral dials when closed; swings open on left-side bronze hinges for calendar and eclipse reading.',
    astronomicalPurpose:
      'Carries the surviving ancient Greek operating manual detailing the 5-turn Metonic spiral, 223-month Saros dial, and planetary cycles.',
    evidenceNotes:
      'Over 2,000 legible micro-engraved characters recovered via surface PTM imaging and micro-focus X-ray tomography.',
    explodeOffset: [0, 0, -18.0],
  },
  {
    id: 'main-plate',
    code: 'MP',
    name: 'Main Bronze Frame Plate',
    greekLabel: 'ΠΛΑΞ ΚΥΡΙΑ',
    subsystem: 'frame',
    preservation: 'Fragment A',
    thicknessMm: 2.2,
    exactRatioStr: 'Fixed chassis datum',
    meshingInputs: ['wooden-case'],
    meshingOutputs: ['corner-pillars', 'b1', 'b2', 'c1', 'l1'],
    mechanicalFunction:
      'Primary structural plate separating the front solar/planetary train from the 11 stacked rear gear strata, machined with inspection cutouts and bronze bearing collars.',
    astronomicalPurpose:
      'Maintains micron-critical center-to-center spacing for all 14 arbors so prime-tooth ratios remain tightly meshed without jamming.',
    evidenceNotes:
      'Core structural datum visible throughout Fragment A, showing recessed bearing holes, spacer pillars, and hand-finished bronze surfaces.',
    explodeOffset: [0, 0, 0],
  },
  {
    id: 'corner-pillars',
    code: 'PL',
    name: 'Turned Corner Pillars & Cotters',
    greekLabel: 'ΣΤΥΛΙΣΚΟΙ',
    subsystem: 'frame',
    preservation: 'Fragment A',
    thicknessMm: 6.0,
    exactRatioStr: 'Fixed spacers',
    meshingInputs: ['main-plate'],
    meshingOutputs: ['zodiac-ring', 'metonic-dial', 'saros-dial'],
    mechanicalFunction:
      'Four stepped bronze pillars secured with tapered wedge cotter pins (no threaded screws) clamp the front and rear dial plates rigidly to the main plate.',
    astronomicalPurpose:
      'Preserves exact axial clearance across 11 gear layers so rotating epicyclic carriers never bind against the engraved dial plates.',
    evidenceNotes:
      'Multiple cylindrical spacers with rectangular cotter slots are preserved in situ on Fragment A.',
    explodeOffset: [0, 0, -0.2],
  },

  // --- 2. INPUT & SOLAR DRIVE (5) ---
  {
    id: 'hand-crank',
    code: 'HC',
    name: 'Side Input Hand Crank',
    greekLabel: 'ΜΑΝΙΒΕΛΑ',
    subsystem: 'drive',
    preservation: 'Reconstructed (Freeth 2008)',
    thicknessMm: 6.0,
    exactRatioStr: '+223/48 turns/yr',
    meshingInputs: [],
    meshingOutputs: ['a1'],
    mechanicalFunction:
      'External bronze crank handle exiting the right casing wall (+X). Turning 4.646 revolutions advances the entire mechanism by exactly 1 tropical year.',
    astronomicalPurpose:
      'Allows an astronomer to scrub smoothly forward or backward through decades to predict eclipses, phases, games, and planetary conjunctions.',
    evidenceNotes:
      'Input shaft bearing survives on the right side of Fragment A feeding crown wheel a1; handle profile reconstructed from Hellenistic clockwork.',
    explodeOffset: [6.2, 0, 2.2],
  },
  {
    id: 'a1',
    code: 'a1',
    name: 'Input Crown Wheel',
    greekLabel: 'Α1 ΣΤΕΦΑΝΗ',
    subsystem: 'drive',
    ...gearMeta('a1'),
    exactRatioStr: EXACT_GEAR_RATIOS.a1,
    meshingInputs: ['hand-crank'],
    meshingOutputs: ['b1'],
    mechanicalFunction:
      '90-degree contrate (crown) gear with 48 axial triangular teeth turning perpendicular input from the side crank directly onto the rim of great wheel b1.',
    astronomicalPurpose:
      'Provides a 48:223 mechanical reduction that makes turning the crank effortless while giving smooth fine control over single-day solar motion.',
    evidenceNotes:
      'Preserved in Fragment A directly beside the main drive wheel b1, one of the oldest surviving right-angle crown gears known.',
    explodeOffset: [3.4, 0, 2.2],
  },
  {
    id: 'b1',
    code: 'b1',
    name: 'Main Solar Drive Wheel',
    greekLabel: 'Β1 ΜΕΓΑΣ ΤΡΟΧΟΣ',
    subsystem: 'drive',
    ...gearMeta('b1'),
    exactRatioStr: EXACT_GEAR_RATIOS.b1,
    meshingInputs: ['a1'],
    meshingOutputs: ['b2', 'sun-pointer', 'cosmos-planets'],
    mechanicalFunction:
      'Iconic four-spoked bronze great wheel with 223 teeth (approx. 130 mm diameter), forming the central rotating hub of the entire instrument.',
    astronomicalPurpose:
      'Completes exactly 1 clockwise revolution per tropical year, directly driving the Mean Sun pointer and feeding both lunar and calendar gear trains.',
    evidenceNotes:
      'The most famous surviving component in Fragment A. Its four tapered spokes and hand-cut triangular teeth anchor the whole reconstruction.',
    explodeOffset: [0, 0, 2.2],
  },
  {
    id: 'b2',
    code: 'b2',
    name: 'Primary Split Drive Gear',
    greekLabel: 'Β2 ΟΔΟΝΤΩΤΟΣ',
    subsystem: 'drive',
    ...gearMeta('b2'),
    exactRatioStr: EXACT_GEAR_RATIOS.b2,
    meshingInputs: ['b1'],
    meshingOutputs: ['c1', 'l1'],
    mechanicalFunction:
      'Coaxial 64-tooth spoked gear mounted behind the main plate on shaft B. Splits solar drive power simultaneously into the lunar (c1) and Metonic/Saros (l1) branches.',
    astronomicalPurpose:
      'Encodes the factor 64 = 2^6 at the root of both the 254/19 sidereal lunar ratio and the 5/19 Metonic spiral ratio.',
    evidenceNotes:
      'Confirmed by 2005 X-ray CT scans inside Fragment A directly coupled via square arbor boss to b1.',
    explodeOffset: [0, 0, -1.4],
  },
  {
    id: 'sun-pointer',
    code: 'SP',
    name: 'Mean Sun Golden Pointer',
    greekLabel: 'ΗΛΙΟΣ ΔΕΙΚΤΗΣ',
    subsystem: 'drive',
    preservation: 'Reconstructed (Freeth 2008)',
    thicknessMm: 1.5,
    exactRatioStr: '-1/1 turns/yr (CW Front)',
    meshingInputs: ['b1'],
    meshingOutputs: [],
    mechanicalFunction:
      'Long sculpted bronze indicator riding coaxial tube B directly above the Zodiac and Egyptian Calendar rings, fitted with a burnished golden solar medallion.',
    astronomicalPurpose:
      'Points simultaneously to the Sun’s mean ecliptic longitude in the Zodiac and the corresponding day on the 365-day Egyptian calendar.',
    evidenceNotes:
      'Inferred from central coaxial output tubes in Fragment A and descriptions on the Front Door inscription.',
    explodeOffset: [0, 0, 6.2],
  },

  // --- 3. LUNAR SIDEREAL TRAIN (5) ---
  {
    id: 'c1',
    code: 'c1',
    name: 'Lunar Input Pinion',
    greekLabel: 'Γ1',
    subsystem: 'lunar',
    ...gearMeta('c1'),
    exactRatioStr: EXACT_GEAR_RATIOS.c1,
    meshingInputs: ['b2'],
    meshingOutputs: ['c2'],
    mechanicalFunction:
      '38-tooth bronze gear mounted on intermediate arbor C, meshing externally with b2 (64T) to inject the prime factor 19 (38 = 2 × 19) into the lunar denominator.',
    astronomicalPurpose:
      'Establishes the fundamental 19-year Metonic cycle denominator shared by both the lunar and calendar trains.',
    evidenceNotes:
      'Exact tooth count of 38 verified by Freeth et al. (2006) CT slice reconstruction in Fragment A.',
    explodeOffset: [0, 0, -1.4],
  },
  {
    id: 'c2',
    code: 'c2',
    name: 'Lunar Intermediate Gear',
    greekLabel: 'Γ2',
    subsystem: 'lunar',
    ...gearMeta('c2'),
    exactRatioStr: EXACT_GEAR_RATIOS.c2,
    meshingInputs: ['c1'],
    meshingOutputs: ['d1'],
    mechanicalFunction:
      'Coaxially pinned to c1 on arbor C, transmitting 48-tooth step-up speed to d1 on arbor D.',
    astronomicalPurpose:
      'Provides the exact 2:1 step-up ratio (48/24) required to multiply the lunar sidereal speed ratio up to 254/19.',
    evidenceNotes:
      'Survived in Fragment A directly stacked behind c1 along arbor C.',
    explodeOffset: [0, 0, -2.4],
  },
  {
    id: 'd1',
    code: 'd1',
    name: 'Lunar Step-Up Pinion',
    greekLabel: 'Δ1',
    subsystem: 'lunar',
    ...gearMeta('d1'),
    exactRatioStr: EXACT_GEAR_RATIOS.d1,
    meshingInputs: ['c2'],
    meshingOutputs: ['d2'],
    mechanicalFunction:
      'Compact 24-tooth pinion on arbor D driven by c2 (48T), doubling angular rate before driving the giant prime wheel d2.',
    astronomicalPurpose:
      'Couples the 19-year base rate into the 254-sidereal-month numerator stage.',
    evidenceNotes:
      'Verified tooth count 24 in Fragment A via 3D X-ray tomography.',
    explodeOffset: [0, 0, -2.4],
  },
  {
    id: 'd2',
    code: 'd2',
    name: '127-Tooth Prime Lunar Wheel',
    greekLabel: 'Δ2 (127)',
    subsystem: 'lunar',
    ...gearMeta('d2'),
    exactRatioStr: EXACT_GEAR_RATIOS.d2,
    meshingInputs: ['d1'],
    meshingOutputs: ['e2'],
    mechanicalFunction:
      'Four-spoked 127-tooth precision bronze gear coaxial with d1 on arbor D, meshing directly with e2 (32T) on shaft E.',
    astronomicalPurpose:
      'Encodes the extraordinary prime number 127 = 254 / 2, enabling the train (64/38)×(48/24)×(127/32) to compute exactly 254 sidereal months in 19 years (27.3213 d/month).',
    evidenceNotes:
      'First accurately counted by Derek de Solla Price and verified to the exact tooth by the 2005 CT scans. Cutting 127 evenly spaced triangular teeth by hand is a tour de force.',
    explodeOffset: [0, 0, -3.4],
  },
  {
    id: 'e2',
    code: 'e2',
    name: 'Sidereal Input Gear',
    greekLabel: 'Ε2',
    subsystem: 'lunar',
    ...gearMeta('e2'),
    exactRatioStr: EXACT_GEAR_RATIOS.e2,
    meshingInputs: ['d2'],
    meshingOutputs: ['e5'],
    mechanicalFunction:
      '32-tooth gear on shaft E receiving the exact sidereal lunar motion from d2 (127T) and passing it coaxial-sleeve-to-sleeve into epicyclic driver e5.',
    astronomicalPurpose:
      'Delivers uniform mean sidereal Moon motion (+254/19 turns/yr) into the Hipparchan anomaly mechanism mounted on turntable e3.',
    evidenceNotes:
      'Confirmed in Fragment A coaxial with the central rear E-arbor complex.',
    explodeOffset: [0, 0, -3.4],
  },

  // --- 4. EPICYCLIC ANOMALY & MOON PHASE (9) ---
  {
    id: 'e3',
    code: 'e3',
    name: 'Epicyclic Turntable Carrier',
    greekLabel: 'Ε3 ΦΟΡΕΥΣ (223)',
    subsystem: 'epicyclic',
    ...gearMeta('e3'),
    exactRatioStr: EXACT_GEAR_RATIOS.e3,
    meshingInputs: ['m3'],
    meshingOutputs: ['k1', 'k2', 'e4'],
    mechanicalFunction:
      'Massive 223-tooth rotating carrier turntable centered on shaft E. Carries the eccentric epicyclic gear pair k1 and k2 orbiting slowly around E.',
    astronomicalPurpose:
      'Rotates once every 8.8826 years, replicating the slow precession of the Moon’s apogee (line of apsides) and generating exactly 239 anomalistic months per Saros.',
    evidenceNotes:
      'Landmark discovery of Freeth et al. (2006) in Fragment A. Its 223 teeth link the ancient Babylonian Saros number straight to Hipparchan lunar theory.',
    explodeOffset: [0, 0, -5.4],
  },
  {
    id: 'e5',
    code: 'e5',
    name: 'Epicyclic Sun Driver',
    greekLabel: 'Ε5',
    subsystem: 'epicyclic',
    ...gearMeta('e5'),
    exactRatioStr: EXACT_GEAR_RATIOS.e5,
    meshingInputs: ['e2'],
    meshingOutputs: ['k1'],
    mechanicalFunction:
      '50-tooth bronze gear spinning with uniform sidereal motion on shaft E inside the rotating carrier frame e3, engaging k1 externally.',
    astronomicalPurpose:
      'Feeds the difference between sidereal lunar rate (254/19) and apogee precession (477/4237) into k1, yielding the exact anomalistic month frequency (56165/4237 turns/yr).',
    evidenceNotes:
      'Clearly resolved inside the stacked Fragment A CT volume behind carrier e3.',
    explodeOffset: [0, 0, -6.4],
  },
  {
    id: 'k1',
    code: 'k1',
    name: 'Pin Epicyclic Gear',
    greekLabel: 'Κ1 ΠΕΙΡΟΣ',
    subsystem: 'epicyclic',
    ...gearMeta('k1'),
    exactRatioStr: EXACT_GEAR_RATIOS.k1,
    meshingInputs: ['e5', 'e3'],
    meshingOutputs: ['k2'],
    mechanicalFunction:
      '50-tooth gear mounted on turntable e3 carrying an upright hardened brass drive pin at radius 11.0 mm that projects axially into the radial slot of gear k2.',
    astronomicalPurpose:
      'Transforms constant-speed anomalistic rotation into a non-uniform angular velocity oscillating smoothly across ±6.0°, embodying Hipparchos’s first lunar anomaly.',
    evidenceNotes:
      'Direct CT evidence in Fragment A shows the protruding cylindrical pin riding inside the precision-machined slot of k2 (Freeth et al. 2006 Nature).',
    explodeOffset: [0, 0, -6.4],
  },
  {
    id: 'k2',
    code: 'k2',
    name: 'Slotted Epicyclic Follower',
    greekLabel: 'Κ2 ΣΧΙΣΜΗ',
    subsystem: 'epicyclic',
    ...gearMeta('k2'),
    exactRatioStr: EXACT_GEAR_RATIOS.k2,
    meshingInputs: ['k1', 'e3'],
    meshingOutputs: ['e6'],
    mechanicalFunction:
      '50-tooth gear mounted 1.15 mm off-center relative to k1 on carrier e3, featuring a precision cut radial slot. As k1’s pin slides inward and outward along the slot, k2 accelerates and decelerates.',
    astronomicalPurpose:
      'Reproduces the elliptical Keplerian speed variation of the real Moon around Earth purely using ancient Greek circular epicycle geometry.',
    evidenceNotes:
      'Arguably the most astonishing archaeological artifact of Hellenistic engineering ever discovered; slot and pin eccentricity verified directly in Fragment A.',
    explodeOffset: [0, 0, -7.4],
  },
  {
    id: 'e6',
    code: 'e6',
    name: 'Epicyclic Return Gear',
    greekLabel: 'Ε6',
    subsystem: 'epicyclic',
    ...gearMeta('e6'),
    exactRatioStr: EXACT_GEAR_RATIOS.e6,
    meshingInputs: ['k2'],
    meshingOutputs: ['e1'],
    mechanicalFunction:
      '50-tooth gear receiving the modulated variable-speed rotation back from slotted gear k2 and returning it to a hollow sleeve on shaft E.',
    astronomicalPurpose:
      'Recombines the rotating carrier frame speed with the modulated anomaly output, producing true ecliptic lunar longitude motion.',
    evidenceNotes:
      'Reconstructed coaxially on E behind k2 to complete the symmetric double-epicyclic transmission.',
    explodeOffset: [0, 0, -7.4],
  },
  {
    id: 'e1',
    code: 'e1',
    name: 'Anomaly Output Pinion',
    greekLabel: 'Ε1',
    subsystem: 'epicyclic',
    ...gearMeta('e1'),
    exactRatioStr: EXACT_GEAR_RATIOS.e1,
    meshingInputs: ['e6'],
    meshingOutputs: ['b0'],
    mechanicalFunction:
      '32-tooth gear transferring the completed anomalistic lunar motion back up to coaxial central shaft B through gear b0.',
    astronomicalPurpose:
      'Couples the rear epicyclic computer cleanly back to the front display stack without disturbing the inner solar arbor.',
    evidenceNotes:
      'Identified in Fragment A bridging shaft E forward to the hollow B-tube assembly.',
    explodeOffset: [0, 0, -4.4],
  },
  {
    id: 'b0',
    code: 'b0',
    name: 'Hollow Lunar Output Tube Gear',
    greekLabel: 'Β0 ΣΩΛΗΝ',
    subsystem: 'epicyclic',
    ...gearMeta('b0'),
    exactRatioStr: EXACT_GEAR_RATIOS.b0,
    meshingInputs: ['e1'],
    meshingOutputs: ['moon-pointer', 'r1-phase-sphere'],
    mechanicalFunction:
      '32-tooth gear keyed to the hollow coaxial sleeve on axis B passing all the way through main plate and solar wheel b1 to drive the Moon pointer on the Front Dial.',
    astronomicalPurpose:
      'Rotates clockwise on the Front Dial at the Moon’s true anomalistic speed (mean 254/19 turns/yr modulated by ±6.0°).',
    evidenceNotes:
      'Nested concentric bronze tubes survive directly through the center of Fragment A.',
    explodeOffset: [0, 0, -4.4],
  },
  {
    id: 'moon-pointer',
    code: 'MP',
    name: 'True Moon Pointer Arm',
    greekLabel: 'ΣΕΛΗΝΗ ΔΕΙΚΤΗΣ',
    subsystem: 'epicyclic',
    preservation: 'Reconstructed (Freeth 2008)',
    thicknessMm: 1.8,
    exactRatioStr: '-254/19 + Δφ(t) (CW Front)',
    meshingInputs: ['b0'],
    meshingOutputs: ['r1-phase-sphere'],
    mechanicalFunction:
      'Mounted directly on the hollow B0 sleeve; sweeps across the Zodiac dial ahead of and behind mean position as k1/k2 modulates its speed.',
    astronomicalPurpose:
      'Displays the Moon’s true ecliptic position along the Zodiac and houses the rotating lunar phase sphere assembly.',
    evidenceNotes:
      'Described in ancient inscriptions as the golden-black lunar ball carried around the ecliptic.',
    explodeOffset: [0, 0, 7.0],
  },
  {
    id: 'r1-phase-sphere',
    code: 'r1',
    name: 'Moon Phase Differential & Sphere',
    greekLabel: 'Ρ1 ΣΦΑΙΡΑ ΣΕΛΗΝΗΣ',
    subsystem: 'epicyclic',
    preservation: 'Reconstructed (Freeth 2008)',
    thicknessMm: 6.5,
    exactRatioStr: 'Elongation ψ = λM − λS',
    meshingInputs: ['b0', 'b1'],
    meshingOutputs: [],
    mechanicalFunction:
      'Miniature 90-degree contrate differential mounted on the Moon pointer arm. Subtracts Mean Sun rotation (b1) from True Moon rotation (b0) to spin a half-silvered, half-blackened sphere around its own axis.',
    astronomicalPurpose:
      'Displays New Moon, First Quarter, Full Moon, and Last Quarter continuously in three dimensions every 29.5302-day synodic month.',
    evidenceNotes:
      'Famous miniature rotating orb originally reconstructed by Michael Wright and validated in the Freeth et al. (2006) model.',
    explodeOffset: [0, 0, 7.5],
  },

  // --- 5. CALENDAR, METONIC, OLYMPIAD & CALLIPPIC TRAIN (11) ---
  {
    id: 'l1',
    code: 'l1',
    name: 'Calendar Branch Pinion',
    greekLabel: 'Λ1',
    subsystem: 'calendar',
    ...gearMeta('l1'),
    exactRatioStr: EXACT_GEAR_RATIOS.l1,
    meshingInputs: ['b2'],
    meshingOutputs: ['l2'],
    mechanicalFunction:
      '38-tooth gear driven by b2 (64T) on shaft L opposite the lunar train, injecting the prime factor 19 into both the Metonic and Saros branches.',
    astronomicalPurpose:
      'Converts annual solar motion into the 19-year Metonic lunisolar synchronization base shared across all rear dials.',
    evidenceNotes:
      'Reconstructed directly from Fragment A upper gear train spacing (Freeth et al. 2008).',
    explodeOffset: [0, 0, -1.4],
  },
  {
    id: 'l2',
    code: 'l2',
    name: 'Metonic Intermediate Gear',
    greekLabel: 'Λ2',
    subsystem: 'calendar',
    ...gearMeta('l2'),
    exactRatioStr: EXACT_GEAR_RATIOS.l2,
    meshingInputs: ['l1'],
    meshingOutputs: ['m1'],
    mechanicalFunction:
      '53-tooth spoked gear coaxial with l1 on arbor L, meshing with m1 (96T).',
    astronomicalPurpose:
      'Supplies the prime factor 53, which cancels cleanly in the Metonic train while simultaneously seeding the 477 = 9 × 53 lunar apsidal precession ratio for e3.',
    evidenceNotes:
      'Exact 53-tooth count established by Freeth et al. (2008) Nature calendar paper.',
    explodeOffset: [0, 0, -2.4],
  },
  {
    id: 'm1',
    code: 'm1',
    name: 'Central Distribution Wheel',
    greekLabel: 'Μ1',
    subsystem: 'calendar',
    ...gearMeta('m1'),
    exactRatioStr: EXACT_GEAR_RATIOS.m1,
    meshingInputs: ['l2'],
    meshingOutputs: ['m2', 'm3'],
    mechanicalFunction:
      'Large 96-tooth spoked gear on arbor M distributing calendar-ratio torque upward to the Metonic dial (m2 -> n1) and downward to the Saros carrier (m3 -> e3).',
    astronomicalPurpose:
      'Unifies the upper Greek calendar dials and the lower Babylonian eclipse dials under one exact mathematical ratio.',
    evidenceNotes:
      'Surviving tooth segments verified inside Fragment A upper hub zone.',
    explodeOffset: [0, 0, -2.4],
  },
  {
    id: 'm2',
    code: 'm2',
    name: 'Metonic Drive Pinion',
    greekLabel: 'Μ2',
    subsystem: 'calendar',
    ...gearMeta('m2'),
    exactRatioStr: EXACT_GEAR_RATIOS.m2,
    meshingInputs: ['m1'],
    meshingOutputs: ['n1'],
    mechanicalFunction:
      '15-tooth pinion coaxial with m1 on arbor M driving n1 (53T) at the upper back Metonic axis N.',
    astronomicalPurpose:
      'Completes the exact Metonic cancellation: (64/38)×(53/96)×(15/53) = 5/19 turns per year.',
    evidenceNotes:
      'Pinion meshing inferred cleanly between M and upper spiral center N in Fragment A/B.',
    explodeOffset: [0, 0, -3.4],
  },
  {
    id: 'n1',
    code: 'n1',
    name: 'Metonic Spiral Main Gear',
    greekLabel: 'Ν1 ΜΕΤΩΝΙΚΟΣ',
    subsystem: 'calendar',
    ...gearMeta('n1'),
    exactRatioStr: EXACT_GEAR_RATIOS.n1,
    meshingInputs: ['m2'],
    meshingOutputs: ['metonic-pointer', 'n2', 'n3'],
    mechanicalFunction:
      '53-tooth spoked wheel at center N rotating clockwise on the Back Face through exactly 5 full turns in 19 years.',
    astronomicalPurpose:
      'Drives the telescopic sliding follower pin across all 235 Corinthian lunar month cells engraved in the 5-turn Metonic spiral.',
    evidenceNotes:
      'Matches the preserved 5-turn spiral groove layout of Fragment B.',
    explodeOffset: [0, 0, -3.4],
  },
  {
    id: 'n2',
    code: 'n2',
    name: 'Olympiad Driver Gear',
    greekLabel: 'Ν2',
    subsystem: 'calendar',
    ...gearMeta('n2'),
    exactRatioStr: EXACT_GEAR_RATIOS.n2,
    meshingInputs: ['n1'],
    meshingOutputs: ['o1'],
    mechanicalFunction:
      '57-tooth gear coaxial with n1 (57 = 3 × 19), canceling the prime 19 directly against n1’s 5/19 turn rate.',
    astronomicalPurpose:
      'Converts the 19-year Metonic cycle into an exact integer 4-year Panhellenic Olympiad cycle: (5/19)×(57/60) = 1/4 turn/yr.',
    evidenceNotes:
      'Freeth et al. (2008) Nature proved this dial tracks the 4-year Crown Games rather than the 76-year Callippic cycle.',
    explodeOffset: [0, 0, -4.4],
  },
  {
    id: 'o1',
    code: 'o1',
    name: 'Olympiad Games Sub-Dial Gear',
    greekLabel: 'Ο1 ΟΛΥΜΠΙΑΣ',
    subsystem: 'calendar',
    ...gearMeta('o1'),
    exactRatioStr: EXACT_GEAR_RATIOS.o1,
    meshingInputs: ['n2'],
    meshingOutputs: ['olympiad-dial'],
    mechanicalFunction:
      '60-tooth spoked wheel meshing externally with n2 on offset axis O; rotates counter-clockwise on the Back Face once every 4.000 years.',
    astronomicalPurpose:
      'Points sequentially to Isthmia/Olympia (Year 1), Nemea/Naa (Year 2), Isthmia/Pythia (Year 3), and Nemea/Halieia (Year 4).',
    evidenceNotes:
      'Quadrant inscriptions ΝΕΜΕΑ, ΙΣΘΜΙΑ, ΠΥΘΙΑ, ΟΛΥΜΠΙΑ, ΝΑΑ, and ΑΛΙΕΙΑ confirmed on Fragment B.',
    explodeOffset: [0, 0, -4.4],
  },
  {
    id: 'n3',
    code: 'n3',
    name: 'Callippic Drive Pinion',
    greekLabel: 'Ν3',
    subsystem: 'calendar',
    ...gearMeta('n3'),
    exactRatioStr: EXACT_GEAR_RATIOS.n3,
    meshingInputs: ['n1'],
    meshingOutputs: ['p1'],
    mechanicalFunction:
      '15-tooth pinion coaxial with n1 initiating a 1:20 reduction stage into the Callippic sub-dial train.',
    astronomicalPurpose:
      'Converts 5 turns per 19 years down toward 1 turn per 76 years (four Metonic cycles minus one day).',
    evidenceNotes:
      'Reconstructed Callippic gear layout per Freeth et al. (2008) inside the upper Metonic spiral housing.',
    explodeOffset: [0, 0, -5.4],
  },
  {
    id: 'p1',
    code: 'p1',
    name: 'Callippic Stage-1 Gear',
    greekLabel: 'Π1',
    subsystem: 'calendar',
    ...gearMeta('p1'),
    exactRatioStr: EXACT_GEAR_RATIOS.p1,
    meshingInputs: ['n3'],
    meshingOutputs: ['p2'],
    mechanicalFunction:
      '60-tooth spoked gear on intermediate shaft P providing a 1:4 reduction from n3 (15T).',
    astronomicalPurpose:
      'Intermediate step indexing each 19-year Metonic period quarter of the grand 76-year Callippic calendar.',
    evidenceNotes:
      'Consistent with Callippic quarter inscriptions noted on the Back Door manual.',
    explodeOffset: [0, 0, -5.4],
  },
  {
    id: 'p2',
    code: 'p2',
    name: 'Callippic Stage-2 Pinion',
    greekLabel: 'Π2',
    subsystem: 'calendar',
    ...gearMeta('p2'),
    exactRatioStr: EXACT_GEAR_RATIOS.p2,
    meshingInputs: ['p1'],
    meshingOutputs: ['q1'],
    mechanicalFunction:
      '12-tooth pinion coaxial with p1 providing a 1:5 reduction into final wheel q1 (60T).',
    astronomicalPurpose:
      'Completes the exact 1/20 divisor so 5/19 × 1/20 = 1/76 turn per tropical year.',
    evidenceNotes:
      'Reconstructed per Freeth et al. (2008) symmetrical left-side upper dial layout.',
    explodeOffset: [0, 0, -6.4],
  },
  {
    id: 'q1',
    code: 'q1',
    name: 'Callippic 76-Year Sub-Dial Gear',
    greekLabel: 'Q1 ΚΑΛΛΙΠΠΟΣ',
    subsystem: 'calendar',
    ...gearMeta('q1'),
    exactRatioStr: EXACT_GEAR_RATIOS.q1,
    meshingInputs: ['p2'],
    meshingOutputs: ['callippic-dial'],
    mechanicalFunction:
      '60-tooth spoked gear at axis Q making one clockwise revolution on the Back Face every 76 exact tropical years.',
    astronomicalPurpose:
      'Tracks the four 19-year Metonic cycles forming one Callippic period (940 lunar months = 27,759 days).',
    evidenceNotes:
      'Symmetric counterpart to the Olympiad sub-dial inside the Metonic 5-turn spiral.',
    explodeOffset: [0, 0, -6.4],
  },

  // --- 6. SAROS & EXELIGMOS ECLIPSE TRAIN (9) ---
  {
    id: 'm3',
    code: 'm3',
    name: 'Apsidal Precession Driver',
    greekLabel: 'Μ3',
    subsystem: 'eclipse',
    ...gearMeta('m3'),
    exactRatioStr: EXACT_GEAR_RATIOS.m3,
    meshingInputs: ['m1'],
    meshingOutputs: ['e3'],
    mechanicalFunction:
      '27-tooth bronze pinion coaxial with m1 meshing directly into the massive 223-tooth rim of carrier e3.',
    astronomicalPurpose:
      'Drives lunar apogee precession at (64/38)×(53/96)×(27/223) = 477/4237 turns/yr (1 revolution in 8.8826 years, within 0.36% of real astronomy).',
    evidenceNotes:
      'Identified by Freeth et al. (2006) uniting the Metonic train to the Saros carrier.',
    explodeOffset: [0, 0, -5.4],
  },
  {
    id: 'e4',
    code: 'e4',
    name: 'Saros Conversion Wheel',
    greekLabel: 'Ε4 (188)',
    subsystem: 'eclipse',
    ...gearMeta('e4'),
    exactRatioStr: EXACT_GEAR_RATIOS.e4,
    meshingInputs: ['e3'],
    meshingOutputs: ['f1'],
    mechanicalFunction:
      '188-tooth four-spoked gear rigidly attached to turntable e3 (188 = 4 × 47). Drives the Saros intermediate pinion f1 (53T).',
    astronomicalPurpose:
      'Eliminates the factor 53 coming from l2 while multiplying by 4 turns, transforming the apogee rate straight into the 4-turn Saros eclipse rate: 940/4237 turns/yr.',
    evidenceNotes:
      'Exact 188-tooth wheel verified inside Fragment A beneath the epicyclic carrier.',
    explodeOffset: [0, 0, -8.4],
  },
  {
    id: 'f1',
    code: 'f1',
    name: 'Saros Cancellation Gear',
    greekLabel: 'F1 (53)',
    subsystem: 'eclipse',
    ...gearMeta('f1'),
    exactRatioStr: EXACT_GEAR_RATIOS.f1,
    meshingInputs: ['e4'],
    meshingOutputs: ['f2'],
    mechanicalFunction:
      '53-tooth spoked intermediate gear on shaft F driven directly by e4 (188T).',
    astronomicalPurpose:
      'Precisely cancels the prime factor 53 introduced by gear l2 six meshes upstream in the calendar branch.',
    evidenceNotes:
      'Confirmed by 3D X-ray CT scans inside Fragment A lower-back gear region.',
    explodeOffset: [0, 0, -8.4],
  },
  {
    id: 'f2',
    code: 'f2',
    name: 'Saros Drive Pinion',
    greekLabel: 'F2',
    subsystem: 'eclipse',
    ...gearMeta('f2'),
    exactRatioStr: EXACT_GEAR_RATIOS.f2,
    meshingInputs: ['f1'],
    meshingOutputs: ['g1'],
    mechanicalFunction:
      '30-tooth bronze pinion coaxial with f1 driving g1 (54T) on the lower spiral dial axis G.',
    astronomicalPurpose:
      'Completes the exact Saros ratio identity: 4 turns of g1 equal exactly 223.000000 synodic months (18 years, 10.88 days).',
    evidenceNotes:
      'Meshes in the lower rear quadrant directly above the Saros dial plate.',
    explodeOffset: [0, 0, -9.3],
  },
  {
    id: 'g1',
    code: 'g1',
    name: 'Saros Spiral Main Gear',
    greekLabel: 'G1 ΣΑΡΟΣ',
    subsystem: 'eclipse',
    ...gearMeta('g1'),
    exactRatioStr: EXACT_GEAR_RATIOS.g1,
    meshingInputs: ['f2'],
    meshingOutputs: ['saros-pointer', 'g2'],
    mechanicalFunction:
      '54-tooth spoked bronze gear at axis G rotating clockwise on the Back Face through 4 full spiral turns per 223-month Saros cycle.',
    astronomicalPurpose:
      'Carries the telescopic eclipse pointer through 51 glyph-bearing lunar/solar eclipse prediction cells across four Archimedes turns.',
    evidenceNotes:
      'Directly matched to the surviving 4-turn Saros dial arcs in Fragments A and F.',
    explodeOffset: [0, 0, -9.3],
  },
  {
    id: 'g2',
    code: 'g2',
    name: 'Exeligmos Take-Off Pinion',
    greekLabel: 'G2',
    subsystem: 'eclipse',
    ...gearMeta('g2'),
    exactRatioStr: EXACT_GEAR_RATIOS.g2,
    meshingInputs: ['g1'],
    meshingOutputs: ['h1'],
    mechanicalFunction:
      '20-tooth pinion coaxial with g1 stepping angular speed down 1:3 to h1 (60T).',
    astronomicalPurpose:
      'Begins the 1:12 reduction converting 4 turns of Saros into 1 turn per 3 Saros cycles (54 years, 33 days).',
    evidenceNotes:
      'Reconstructed inside the lower rear dial stack per Freeth et al. (2008).',
    explodeOffset: [0, 0, -10.2],
  },
  {
    id: 'h1',
    code: 'h1',
    name: 'Exeligmos Intermediate Wheel',
    greekLabel: 'H1',
    subsystem: 'eclipse',
    ...gearMeta('h1'),
    exactRatioStr: EXACT_GEAR_RATIOS.h1,
    meshingInputs: ['g2'],
    meshingOutputs: ['h2'],
    mechanicalFunction:
      '60-tooth spoked wheel on shaft H driven by g2 (20T).',
    astronomicalPurpose:
      'Intermediate 1:3 reduction aligning the Exeligmos sub-dial offset cleanly inside the lower left sector of the Saros spiral.',
    evidenceNotes:
      'Matches the small recessed Exeligmos subsidiary dial visible on Fragment A/F.',
    explodeOffset: [0, 0, -10.2],
  },
  {
    id: 'h2',
    code: 'h2',
    name: 'Exeligmos Final Pinion',
    greekLabel: 'H2',
    subsystem: 'eclipse',
    ...gearMeta('h2'),
    exactRatioStr: EXACT_GEAR_RATIOS.h2,
    meshingInputs: ['h1'],
    meshingOutputs: ['i1'],
    mechanicalFunction:
      '15-tooth pinion coaxial with h1 completing a 1:4 reduction into i1 (60T).',
    astronomicalPurpose:
      'Combined with g2/h1 (1/3 × 1/4 = 1/12), produces one Exeligmos turn per 3 Saros cycles.',
    evidenceNotes:
      'Verified ratio math from Freeth et al. (2008) Nature.',
    explodeOffset: [0, 0, -11.0],
  },
  {
    id: 'i1',
    code: 'i1',
    name: 'Exeligmos 54-Year Sub-Dial Gear',
    greekLabel: 'I1 ΕΞΕΛΙΓΜΟΣ',
    subsystem: 'eclipse',
    ...gearMeta('i1'),
    exactRatioStr: EXACT_GEAR_RATIOS.i1,
    meshingInputs: ['h2'],
    meshingOutputs: ['exeligmos-dial'],
    mechanicalFunction:
      '60-tooth spoked wheel rotating clockwise once every 54 years and 33 days (669 synodic months).',
    astronomicalPurpose:
      'Indicates whether to add +0h, +8h (Η), or +16h (ΙΣ) to the eclipse hour inscribed on the Saros glyph cell, accounting for Earth’s 1/3-day rotation offset per Saros.',
    evidenceNotes:
      'Glyphs Η (8) and ΙΣ (16) directly preserved on the Exeligmos dial in Fragment F.',
    explodeOffset: [0, 0, -11.0],
  },

  // --- 7. FRONT COSMOS & DIALS (5) ---
  {
    id: 'zodiac-ring',
    code: 'ZR',
    name: 'Fixed Zodiac Scale Plate',
    greekLabel: 'ΖΩΔΙΑΚΟΣ ΚΥΚΛΟΣ',
    subsystem: 'front-dials',
    preservation: 'Fragment C',
    thicknessMm: 2.0,
    exactRatioStr: 'Fixed 360° reference',
    meshingInputs: ['corner-pillars'],
    meshingOutputs: ['egyptian-calendar-ring', 'parapegma-plates'],
    mechanicalFunction:
      'Stationary bronze dial plate surrounding the central Cosmos aperture, precision-engraved with 360 degree divisions, Greek constellation names, and Parapegma index letters.',
    astronomicalPurpose:
      'Serves as the absolute ecliptic coordinate frame for the Sun, Moon, planetary spherelets, and lunar nodal hand.',
    evidenceNotes:
      'Preserved arc sections in Fragment C carry fine 1° tick marks and uncial names like ΖΥΓΟΣ (Libra) and ΣΚΟΡΠΙΟΣ (Scorpius).',
    explodeOffset: [0, 0, 8.6],
  },
  {
    id: 'egyptian-calendar-ring',
    code: 'CR',
    name: 'Movable 365-Day Egyptian Ring',
    greekLabel: 'ΑΙΓΥΠΤΙΑΚΟΝ ΕΤΟΣ',
    subsystem: 'front-dials',
    preservation: 'Fragment C',
    thicknessMm: 1.8,
    exactRatioStr: 'Manual ±1 day / 4 yr',
    meshingInputs: ['zodiac-ring'],
    meshingOutputs: [],
    mechanicalFunction:
      'Removable bronze outer ring pierced with 365 indexing holes. Users lift a locating pin and shift the ring by one hole every four years.',
    astronomicalPurpose:
      'Compensates for the 1/4-day leap-year drift between the 365-day Egyptian civil calendar and the 365.2422-day tropical solar year.',
    evidenceNotes:
      'Tiny evenly spaced pin holes along the perimeter of Fragment C proved the calendar ring was manually adjustable.',
    explodeOffset: [0, 0, 9.5],
  },
  {
    id: 'parapegma-plates',
    code: 'PP',
    name: 'Upper & Lower Parapegma Plates',
    greekLabel: 'ΠΑΡΑΠΗΓΜΑ',
    subsystem: 'front-dials',
    preservation: 'Fragment C',
    thicknessMm: 1.8,
    exactRatioStr: 'Fixed star almanac',
    meshingInputs: ['zodiac-ring'],
    meshingOutputs: [],
    mechanicalFunction:
      'Paired rectangular bronze plaques mounted above and below the Zodiac circle engraved with keyed Greek letters (Α–Ω).',
    astronomicalPurpose:
      'Acts as a mechanical stellar almanac predicting heliacal risings and settings of key navigation stars (Pleiades, Sirius, Arcturus, Orion) indexed to the Sun’s Zodiac degree.',
    evidenceNotes:
      'Partially preserved Greek almanac lines recovered on Fragment C directly matching the zodiacal index letters.',
    explodeOffset: [0, 0, 8.6],
  },
  {
    id: 'cosmos-planets',
    code: 'CP',
    name: 'Freeth 2021 Planetary Cosmos',
    greekLabel: 'ΚΟΣΜΟΣ ΠΛΑΝΗΤΩΝ',
    subsystem: 'front-dials',
    preservation: 'Reconstructed (Freeth 2021)',
    thicknessMm: 14.0,
    exactRatioStr: '5 epicyclic gear nests',
    meshingInputs: ['b1'],
    meshingOutputs: [],
    mechanicalFunction:
      'Ultra-compact stacked concentric hollow tubes and epicyclic pin-and-slot rings tucked behind the front dial driving five distinct stone/metallic planetary spherelets.',
    astronomicalPurpose:
      'Models the ancient Greek geocentric Cosmos including Mercury (145/46), Venus (289/462), Mars (42/79), Jupiter (6/71), and Saturn (15/442), complete with authentic retrograde loops.',
    evidenceNotes:
      'Synthesized by Tony Freeth & the UCL team in Scientific Reports (March 2021) matching Front Cover period inscriptions.',
    explodeOffset: [0, 0, 5.1],
  },
  {
    id: 'draconic-pointer',
    code: 'DP',
    name: 'Draconic Lunar Node Hand',
    greekLabel: 'ΔΡΑΚΩΝ ΚΟΜΒΟΣ',
    subsystem: 'front-dials',
    preservation: 'Reconstructed (Freeth 2021)',
    thicknessMm: 1.5,
    exactRatioStr: '+1/18.618 turns/yr (CCW)',
    meshingInputs: ['cosmos-planets'],
    meshingOutputs: [],
    mechanicalFunction:
      'Double-ended serpent-headed bronze pointer rotating slowly counter-clockwise on the Front Dial through one full turn every 18.618 years.',
    astronomicalPurpose:
      'Marks the ascending and descending lunar nodes where the Moon crosses the ecliptic. Eclipses occur only when the Sun and Moon align near this Dragon Hand.',
    evidenceNotes:
      'Mentioned in historical descriptions of Hellenistic geared planetaria and integrated into the Freeth 2021 Front Cosmos model.',
    explodeOffset: [0, 0, 7.8],
  },

  // --- 8. BACK SPIRAL DIALS (7) ---
  {
    id: 'metonic-dial',
    code: 'MD',
    name: 'Upper Back Metonic Spiral Plate',
    greekLabel: 'ΜΕΤΩΝΙΚΟΣ ΚΥΚΛΟΣ',
    subsystem: 'back-dials',
    preservation: 'Fragment B',
    thicknessMm: 2.0,
    exactRatioStr: '5-turn spiral (235 mo)',
    meshingInputs: ['corner-pillars'],
    meshingOutputs: ['metonic-pointer', 'olympiad-dial', 'callippic-dial'],
    mechanicalFunction:
      'Engraved bronze plate housing a precision 5-turn Archimedes spiral groove subdivided into 235 cells for the Corinthian lunisolar months.',
    astronomicalPurpose:
      'Reconciles 19 tropical solar years with 235 synodic lunar months to within 2 hours, dictating which years receive an intercalary 13th month.',
    evidenceNotes:
      'Large engraved arcs and Corinthian month names survive clearly on Fragment B (Freeth et al. 2008 Nature).',
    explodeOffset: [0, 0, -13.6],
  },
  {
    id: 'metonic-pointer',
    code: 'MPT',
    name: 'Metonic Telescopic Follower Pointer',
    greekLabel: 'ΔΕΙΚΤΗΣ ΜΕΤΩΝΟΣ',
    subsystem: 'back-dials',
    preservation: 'Fragment B',
    thicknessMm: 2.2,
    exactRatioStr: '+5/19 turns/yr (CW Back)',
    meshingInputs: ['n1'],
    meshingOutputs: [],
    mechanicalFunction:
      'Slotted bronze radial pointer mounted on n1 featuring a sliding brass follower carriage with a ruby/brass stylus riding continuously inside the 5-turn Archimedes groove.',
    astronomicalPurpose:
      'Automatically spirals outward across all 5 turns over 19 years, pointing to the exact Corinthian month and year.',
    evidenceNotes:
      'Confirmed by groove wear and pointer design described on the Back Door manual.',
    explodeOffset: [0, 0, -14.8],
  },
  {
    id: 'olympiad-dial',
    code: 'OD',
    name: 'Olympiad Subsidiary Dial',
    greekLabel: 'ΟΛΥΜΠΙΑΣ / ΣΤΕΦΑΝΙΤΗΣ',
    subsystem: 'back-dials',
    preservation: 'Fragment B',
    thicknessMm: 1.6,
    exactRatioStr: '-1/4 turns/yr (CCW Back)',
    meshingInputs: ['o1'],
    meshingOutputs: [],
    mechanicalFunction:
      'Small circular quadrant sub-dial nested inside the right side of the Metonic spiral plate, driven counter-clockwise by o1.',
    astronomicalPurpose:
      'Tracks the 4-year cycle of the sacred Panhellenic Crown Games: Olympia, Pythia, Nemea, Isthmia, plus Naa (Dodona) and Halieia (Rhodes).',
    evidenceNotes:
      'Deciphered in Freeth et al. (2008), connecting astronomical timekeeping directly to ancient Greek civic life.',
    explodeOffset: [0, 0, -14.4],
  },
  {
    id: 'callippic-dial',
    code: 'CD',
    name: 'Callippic 76-Year Subsidiary Dial',
    greekLabel: 'ΚΑΛΛΙΠΠΙΚΟΣ',
    subsystem: 'back-dials',
    preservation: 'Reconstructed (Freeth 2008)',
    thicknessMm: 1.6,
    exactRatioStr: '+1/76 turns/yr (CW Back)',
    meshingInputs: ['q1'],
    meshingOutputs: [],
    mechanicalFunction:
      'Quadrant sub-dial nested on the upper-left inside the Metonic spiral, making one complete revolution every 76 years.',
    astronomicalPurpose:
      'Refines the Metonic calendar by dropping 1 day every 4 cycles (940 months = 27,759 days) to eliminate seasonal calendar drift.',
    evidenceNotes:
      'Referenced in the back plate inscriptions and reconstructed symmetrically beside the Olympiad dial.',
    explodeOffset: [0, 0, -14.4],
  },
  {
    id: 'saros-dial',
    code: 'SD',
    name: 'Lower Back Saros Eclipse Plate',
    greekLabel: 'ΣΑΡΟΣ ΕΚΛΕΙΨΕΙΣ',
    subsystem: 'back-dials',
    preservation: 'Fragment A',
    thicknessMm: 2.0,
    exactRatioStr: '4-turn spiral (223 mo)',
    meshingInputs: ['corner-pillars'],
    meshingOutputs: ['saros-pointer', 'exeligmos-dial'],
    mechanicalFunction:
      'Engraved bronze plate featuring a 4-turn Archimedes spiral divided into 223 lunar month cells, 51 of which carry recessed eclipse prediction glyphs.',
    astronomicalPurpose:
      'Predicts every solar (Η) and lunar (Σ) eclipse season across the 18-year, 11-day, 8-hour Babylonian Saros period with its inscribed local hour.',
    evidenceNotes:
      'Famous eclipse glyphs discovered inside Fragment A and Fragment F, decoded in Freeth et al. (2008, 2014).',
    explodeOffset: [0, 0, -13.6],
  },
  {
    id: 'saros-pointer',
    code: 'SPT',
    name: 'Saros Telescopic Follower Pointer',
    greekLabel: 'ΔΕΙΚΤΗΣ ΣΑΡΟΥ',
    subsystem: 'back-dials',
    preservation: 'Fragment A',
    thicknessMm: 2.2,
    exactRatioStr: '+940/4237 turns/yr (CW Back)',
    meshingInputs: ['g1'],
    meshingOutputs: [],
    mechanicalFunction:
      'Slotted radial bronze bar driven by g1 carrying a gleaming sliding stylus carriage constrained to track smoothly through all 4 Saros spiral grooves.',
    astronomicalPurpose:
      'Highlights the active synodic month cell and instantly alerts the astronomer when entering any of the 51 Σ / Η eclipse-bearing cells.',
    evidenceNotes:
      'Reconstructed to match the exact 4-turn spiral radius profile of Fragment A.',
    explodeOffset: [0, 0, -14.8],
  },
  {
    id: 'exeligmos-dial',
    code: 'ED',
    name: 'Exeligmos Triple-Saros Sub-Dial',
    greekLabel: 'ΕΞΕΛΙΓΜΟΣ',
    subsystem: 'back-dials',
    preservation: 'Fragment D',
    thicknessMm: 1.6,
    exactRatioStr: '+235/12711 turns/yr (CW)',
    meshingInputs: ['i1'],
    meshingOutputs: [],
    mechanicalFunction:
      'Circular 3-sector subsidiary dial nested inside the lower-left of the Saros spiral, completing 1 turn every 54 years and 33 days.',
    astronomicalPurpose:
      'Displays +0h (blank), +8h (Η), or +16h (ΙΣ) to correct the predicted eclipse time for Earth’s 8-hour longitudinal shift each Saros.',
    evidenceNotes:
      'Three-part sector markers with engraved Greek numerals confirmed on Fragments A and F.',
    explodeOffset: [0, 0, -14.4],
  },
];

export const PARTS_BY_ID: Record<string, PartDefinition> = Object.fromEntries(
  PARTS_CATALOG.map((p) => [p.id, p])
);

export function isConfirmedFragment(status: PreservationStatus): boolean {
  return status.startsWith('Fragment');
}
