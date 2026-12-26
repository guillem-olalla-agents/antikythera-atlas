import { describe, expect, it } from 'vitest';
import {
  CASING_INNER,
  GEAR_BY_ID,
  GEAR_SPECS,
  REAR_MESH_PAIRS,
  getGearWorldXY,
} from '../src/data/gearLayout';
import { PARTS_BY_ID, PARTS_CATALOG } from '../src/data/partsCatalog';

describe('Gear layout geometry & parts catalog integrity', () => {
  it('ensures every meshing rear gear pair touches exactly at r1 + r2 (< 1e-9 cm)', () => {
    expect(REAR_MESH_PAIRS.length).toBe(15);

    for (const pair of REAR_MESH_PAIRS) {
      const g1 = GEAR_BY_ID[pair.driver];
      const g2 = GEAR_BY_ID[pair.driven];
      expect(g1, `Missing driver ${pair.driver}`).toBeDefined();
      expect(g2, `Missing driven ${pair.driven}`).toBeDefined();

      const p1 = getGearWorldXY(g1)!;
      const p2 = getGearWorldXY(g2)!;
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const target = (pair.module * (g1.teeth + g2.teeth)) / 2;
      expect(Math.abs(dist - target), `${pair.driver}-${pair.driven}`).toBeLessThan(1e-9);
    }
  });

  it('has zero collisions between non-meshing gears on the same Z layer', () => {
    const meshingSet = new Set(
      REAR_MESH_PAIRS.map((p) => [p.driver, p.driven].sort().join(':'))
    );

    for (let i = 0; i < GEAR_SPECS.length; i++) {
      for (let j = i + 1; j < GEAR_SPECS.length; j++) {
        const g1 = GEAR_SPECS[i];
        const g2 = GEAR_SPECS[j];
        const p1 = getGearWorldXY(g1);
        const p2 = getGearWorldXY(g2);
        if (!p1 || !p2) continue;
        if (Math.abs(g1.z - g2.z) >= 0.2) continue;

        const key = [g1.id, g2.id].sort().join(':');
        if (meshingSet.has(key)) continue;

        const rOuter1 = (g1.teeth * g1.module) / 2 + g1.module;
        const rOuter2 = (g2.teeth * g2.module) / 2 + g2.module;
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        const clearance = dist - (rOuter1 + rOuter2);
        expect(clearance, `Collision between ${g1.id} and ${g2.id}`).toBeGreaterThan(0.5);
      }
    }
  });

  it('keeps every rear gear envelope inside the wooden casing interior', () => {
    for (const g of GEAR_SPECS) {
      const p = getGearWorldXY(g);
      if (!p) continue;
      const rOuter = (g.teeth * g.module) / 2 + g.module;
      expect(Math.abs(p.x) + rOuter, `${g.id} X overflow`).toBeLessThanOrEqual(CASING_INNER.halfW);
      expect(Math.abs(p.y) + rOuter, `${g.id} Y overflow`).toBeLessThanOrEqual(CASING_INNER.halfH);
    }
  });

  it('keeps crown gear a1 cleanly between Main Plate and Front Dial', () => {
    const a1 = GEAR_BY_ID.a1;
    const rPitch = (a1.teeth * a1.module) / 2;
    expect(a1.z - rPitch).toBeGreaterThan(0.2);
    expect(a1.z + rPitch).toBeLessThan(2.85);
  });

  it('contains 56 unique documented parts with valid coupling graph links', () => {
    expect(PARTS_CATALOG.length).toBe(56);
    const ids = new Set<string>();

    for (const part of PARTS_CATALOG) {
      expect(ids.has(part.id), `Duplicate ID ${part.id}`).toBe(false);
      ids.add(part.id);
      expect(part.name.length).toBeGreaterThan(3);
      expect(part.mechanicalFunction.length).toBeGreaterThan(20);
      expect(part.astronomicalPurpose.length).toBeGreaterThan(20);
      expect(part.evidenceNotes.length).toBeGreaterThan(15);

      for (const link of [...part.meshingInputs, ...part.meshingOutputs]) {
        expect(PARTS_BY_ID[link], `Broken link ${link} on ${part.id}`).toBeDefined();
      }
    }
  });
});
