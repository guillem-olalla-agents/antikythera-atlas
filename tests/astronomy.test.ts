import { describe, expect, it } from 'vitest';
import { SPIRAL_SPECS, spiralPoint } from '../src/data/gearLayout';
import { SAROS_GLYPHS, SAROS_YEARS } from '../src/data/historicalEpochs';
import { computeTelemetry } from '../src/simulation/astronomy';
import { computeMechanismState } from '../src/simulation/kinematics';

describe('Astronomical telemetry, calendar ring, eclipses & spiral geometry', () => {
  it('aligns Epoch 0 (12 May 205 BC) with Saros eclipse glyph Η (Solar)', () => {
    const tel = computeTelemetry(computeMechanismState(0), 0);
    expect(tel.historicalYearLabel).toBe('205 BC');
    expect(tel.sarosCell).toBe(1);
    expect(tel.activeEclipse).not.toBeNull();
    expect(tel.activeEclipse?.glyph.glyph).toBe('Η');
    expect(tel.exeligmosHours).toBe(0);
    expect(SAROS_GLYPHS.length).toBe(51);
  });

  it('advances Exeligmos hour shift by +8h, +16h, then wraps to +0h across 3 Saros cycles', () => {
    const t0 = computeTelemetry(computeMechanismState(0), 0);
    const t1 = computeTelemetry(computeMechanismState(SAROS_YEARS + 0.0001), 0);
    const t2 = computeTelemetry(computeMechanismState(2 * SAROS_YEARS + 0.0001), 0);
    const t3 = computeTelemetry(computeMechanismState(3 * SAROS_YEARS + 0.0001), 0);

    expect(t0.exeligmosHours).toBe(0);
    expect(t1.exeligmosHours).toBe(8);
    expect(t2.exeligmosHours).toBe(16);
    expect(t3.exeligmosHours).toBe(0);

    expect(t1.activeEclipse?.correctedHour).toBe((t0.activeEclipse!.glyph.baseHour + 8) % 24);
    expect(t2.activeEclipse?.correctedHour).toBe((t0.activeEclipse!.glyph.baseHour + 16) % 24);
  });

  it('shifts the Egyptian civil calendar cleanly with manual leap-day ring calibration', () => {
    const base = computeTelemetry(computeMechanismState(0.05), 0);
    const shifted = computeTelemetry(computeMechanismState(0.05), -1);
    expect(shifted.egyptianDay).toBe(base.egyptianDay + 1);
  });

  it('maintains strictly monotonic Archimedes spiral radius on both Metonic and Saros dials', () => {
    for (const kind of ['metonic', 'saros'] as const) {
      const spec = SPIRAL_SPECS[kind];
      let prevR = -1;
      for (let i = 0; i <= 100; i++) {
        const u = i / 100;
        const p = spiralPoint(u, spec.turns, spec.rInner, spec.rOuter, spec.startAngle);
        expect(p.r).toBeGreaterThan(prevR);
        prevR = p.r;
      }
      const pEnd = spiralPoint(1, spec.turns, spec.rInner, spec.rOuter, spec.startAngle);
      expect(pEnd.r).toBeCloseTo(spec.rOuter, 12);
    }
  });
});
