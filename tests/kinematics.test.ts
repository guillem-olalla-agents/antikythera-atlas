import { describe, expect, it } from 'vitest';
import { EPICYCLIC } from '../src/data/gearLayout';
import { computeMechanismState, solvePinAndSlot, TWO_PI } from '../src/simulation/kinematics';

describe('Antikythera mechanical kinematics & exact ratios', () => {
  it('computes exact astronomical gear train ratios over 1 tropical year', () => {
    const s = computeMechanismState(1.0);
    const d = s.gearDeltaAngles;

    // Sidereal lunar months per year = 254 / 19
    expect(d.e2 / TWO_PI).toBeCloseTo(254 / 19, 12);

    // Metonic 5-turn spiral = +5 / 19 turns per year (CW on Back Face!)
    expect(d.n1 / TWO_PI).toBeCloseTo(5 / 19, 12);
    expect(computeMechanismState(19.0).gearDeltaAngles.n1 / TWO_PI).toBeCloseTo(5.0, 12);

    // Olympiad 4-year dial = -1 / 4 turns per year (CCW on Back Face, Freeth 2008!)
    expect(d.o1 / TWO_PI).toBeCloseTo(-1 / 4, 12);

    // Callippic 76-year dial = +1 / 76 turns per year (CW on Back Face!)
    expect(d.q1 / TWO_PI).toBeCloseTo(1 / 76, 12);

    // Lunar apogee precession carrier e3 = +477 / 4237 turns per year (~8.8826 yrs/turn)
    expect(d.e3 / TWO_PI).toBeCloseTo(477 / 4237, 12);

    // Saros 4-turn spiral g1 = +940 / 4237 turns per year (4 turns in 223 synodic months)
    expect(d.g1 / TWO_PI).toBeCloseTo(940 / 4237, 12);
    const sarosYears = (223 * 19) / 235;
    expect(computeMechanismState(sarosYears).gearDeltaAngles.g1 / TWO_PI).toBeCloseTo(4.0, 12);

    // Anomalistic months in exactly 1 Saros = 239.000000 exact!
    const anomTurnsPerSaros =
      (computeMechanismState(sarosYears).gearDeltaAngles.e5 -
        computeMechanismState(sarosYears).gearDeltaAngles.e3) /
      TWO_PI;
    expect(anomTurnsPerSaros).toBeCloseTo(239.0, 12);

    // Exeligmos triple-Saros dial = 1/12 of g1 (1 turn = 3 Saros cycles = 669 synodic months)
    expect(d.i1 / d.g1).toBeCloseTo(1 / 12, 12);
    expect(computeMechanismState(3 * sarosYears).gearDeltaAngles.i1 / TWO_PI).toBeCloseTo(1.0, 12);
  });

  it('obeys exact right-handed visual CW/CCW sign parity on Front and Back faces', () => {
    const dt = 0.01;
    const s = computeMechanismState(dt);
    const d = s.gearDeltaAngles;

    // Front Face (+Z toward viewer): CW = negative angle around +Z
    expect(d.b1).toBeLessThan(0); // Sun pointer CW
    expect(d.b0).toBeLessThan(0); // Moon pointer CW

    // Back Face (-Z toward viewer): CW = positive angle around +Z
    expect(d.n1).toBeGreaterThan(0); // Metonic CW
    expect(d.q1).toBeGreaterThan(0); // Callippic CW
    expect(d.g1).toBeGreaterThan(0); // Saros CW
    expect(d.i1).toBeGreaterThan(0); // Exeligmos CW
    expect(d.o1).toBeLessThan(0); // Olympiad CCW (Freeth 2008!)

    // e3 apogee precession turns same direction as e5 sidereal input
    expect(Math.sign(d.e3)).toBe(Math.sign(d.e5));
  });

  it('satisfies exact pin-in-slot geometric constraint with zero jumps across 360°', () => {
    let maxAnomalyDeg = 0;
    let prevDelta = 0;

    for (let i = 0; i <= 360; i++) {
      const th = (i / 360) * TWO_PI;
      const sol = solvePinAndSlot(th);

      // Distance from k1 pin to k2 radial slot centerline must be zero (< 1e-12)
      const dx = sol.pinX - (EPICYCLIC.rEK + EPICYCLIC.eOffset);
      const dy = sol.pinY;
      const nx = -Math.sin(sol.thetaK2);
      const ny = Math.cos(sol.thetaK2);
      const perpDist = Math.abs(dx * nx + dy * ny);
      expect(perpDist).toBeLessThan(1e-12);

      // Radial position along slot stays inside machined slot bounds
      const rSlot = Math.hypot(dx, dy);
      expect(rSlot).toBeGreaterThan(EPICYCLIC.slotInner);
      expect(rSlot).toBeLessThan(EPICYCLIC.slotOuter);

      const deg = Math.abs((sol.deltaPhi * 180) / Math.PI);
      if (deg > maxAnomalyDeg) maxAnomalyDeg = deg;

      if (i > 0) {
        expect(Math.abs(sol.deltaPhi - prevDelta)).toBeLessThan(0.05);
      }
      prevDelta = sol.deltaPhi;
    }

    const expectedPeakDeg = (Math.asin(EPICYCLIC.eOffset / EPICYCLIC.rPin) * 180) / Math.PI;
    expect(maxAnomalyDeg).toBeCloseTo(expectedPeakDeg, 2);
  });

  it('locks k1 pin and k2 radial slot at zero static phase offset', () => {
    const s = computeMechanismState(0.37);
    expect(s.k1LocalAngle).toBe(s.gearDeltaAngles.k1);
    expect(s.k2LocalAngle).toBe(s.gearDeltaAngles.k2);
  });

  it('produces genuine planetary retrograde motion on Mercury, Venus, and Mars', () => {
    const sawRetro: Record<string, boolean> = {
      mercury: false,
      venus: false,
      mars: false,
    };

    for (let i = 0; i < 400; i++) {
      const t = i * 0.008; // 3.2 years spans full synodic cycles of all three
      const s = computeMechanismState(t);
      for (const p of s.planets) {
        if (p.id in sawRetro && p.isRetrograde) {
          sawRetro[p.id] = true;
        }
      }
    }

    expect(sawRetro.mercury).toBe(true);
    expect(sawRetro.venus).toBe(true);
    expect(sawRetro.mars).toBe(true);
  });
});
