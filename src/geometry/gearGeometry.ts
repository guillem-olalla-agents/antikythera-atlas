/**
 * Procedural Hellenistic bronze gear geometry generator.
 * - Authentic triangular teeth (~60° flanks, flat tips, slight root clearance)
 * - Classical 4-spoked lightening windows for large wheels
 * - Machined radial slot cut directly through k2 so k1's pin slides inside it
 * - 90-degree axial crown wheels (a1 48T input contrate & r1 Moon-phase differential)
 */

import * as THREE from 'three';
import { EPICYCLIC, type GearSpec } from '../data/gearLayout';

/**
 * Generates an extruded spur gear centered at (0, 0, 0) spanning [-thickness/2, +thickness/2] along Z.
 */
export function createSpurGearGeometry(spec: GearSpec): THREE.BufferGeometry {
  const { teeth, module: m, thickness, spokes, boreRadius, isSlottedPin } = spec;
  const rPitch = (teeth * m) / 2;
  const rOuter = rPitch + 0.85 * m;
  const rRoot = Math.max(boreRadius + 0.08, rPitch - 1.0 * m);
  const step = (Math.PI * 2) / teeth;

  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const aRoot1 = a - 0.42 * step;
    const aTip1 = a - 0.08 * step;
    const aTip2 = a + 0.08 * step;
    const aRoot2 = a + 0.42 * step;

    const p0x = Math.cos(aRoot1) * rRoot;
    const p0y = Math.sin(aRoot1) * rRoot;
    if (i === 0) {
      shape.moveTo(p0x, p0y);
    } else {
      shape.lineTo(p0x, p0y);
    }
    shape.lineTo(Math.cos(aTip1) * rOuter, Math.sin(aTip1) * rOuter);
    shape.lineTo(Math.cos(aTip2) * rOuter, Math.sin(aTip2) * rOuter);
    shape.lineTo(Math.cos(aRoot2) * rRoot, Math.sin(aRoot2) * rRoot);
  }
  shape.closePath();

  // Central arbor bore
  const bore = new THREE.Path();
  bore.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
  shape.holes.push(bore);

  // Classical Hellenistic spoked lightening cutouts
  const rimWidth = Math.max(0.28, m * 5.2);
  const hubRadius = Math.max(boreRadius + 0.24, rRoot * 0.28);
  const winInner = hubRadius + 0.06;
  const winOuter = rRoot - rimWidth;

  if (spokes >= 3 && winOuter - winInner > 0.35 && !isSlottedPin) {
    const spokeHalfAng = Math.max(0.08, Math.min(0.2, 0.22 / (rRoot * 0.22 + 0.45)));
    const sector = (Math.PI * 2) / spokes;
    const arcSteps = 10;

    for (let s = 0; s < spokes; s++) {
      const a0 = s * sector + spokeHalfAng;
      const a1 = (s + 1) * sector - spokeHalfAng;
      if (a1 <= a0 + 0.12) continue;

      const hole = new THREE.Path();
      for (let k = 0; k <= arcSteps; k++) {
        const ang = a0 + ((a1 - a0) * k) / arcSteps;
        const x = Math.cos(ang) * winOuter;
        const y = Math.sin(ang) * winOuter;
        if (k === 0) hole.moveTo(x, y);
        else hole.lineTo(x, y);
      }
      for (let k = arcSteps; k >= 0; k--) {
        const ang = a0 + ((a1 - a0) * k) / arcSteps;
        hole.lineTo(Math.cos(ang) * winInner, Math.sin(ang) * winInner);
      }
      hole.closePath();
      shape.holes.push(hole);
    }
  }

  // Machined through radial slot on slotted follower k2
  if (isSlottedPin) {
    const sx0 = EPICYCLIC.slotInner;
    const sx1 = Math.min(rRoot - 0.18, EPICYCLIC.slotOuter);
    const hw = EPICYCLIC.slotHalfWidth;
    const slot = new THREE.Path();
    slot.moveTo(sx0, -hw);
    slot.lineTo(sx1, -hw);
    slot.absarc(sx1, 0, hw, -Math.PI / 2, Math.PI / 2, false);
    slot.lineTo(sx0, hw);
    slot.absarc(sx0, 0, hw, Math.PI / 2, (3 * Math.PI) / 2, false);
    slot.closePath();
    shape.holes.push(slot);
  }

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: Math.min(0.012, thickness * 0.08),
    bevelSize: Math.min(0.01, m * 0.18),
    bevelSegments: 1,
    curveSegments: 1,
  };

  const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geom.translate(0, 0, -thickness / 2);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a 90-degree axial contrate (crown) gear wheel centered at (0,0,0),
 * with axis along Z and triangular teeth projecting toward -Z.
 */
export function createCrownGearGeometry(
  teeth: number,
  module: number,
  thickness: number,
  boreRadius: number
): THREE.BufferGeometry {
  const rPitch = (teeth * module) / 2;
  const rInner = Math.max(boreRadius + 0.18, rPitch - 0.28);
  const rOuter = rPitch + 0.16;

  // Base bronze disc
  const discShape = new THREE.Shape();
  discShape.absarc(0, 0, rOuter, 0, Math.PI * 2, false);
  const bore = new THREE.Path();
  bore.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
  discShape.holes.push(bore);

  const disc = new THREE.ExtrudeGeometry(discShape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 24,
  });
  disc.translate(0, 0, -thickness / 2);

  // Merge axial triangular crown teeth around the rim on -Z side
  const discPos = disc.getAttribute('position');
  const positions: number[] = Array.from(discPos.array);
  const toothHeight = module * 2.1;
  const toothDepth = rOuter - rInner;
  const step = (Math.PI * 2) / teeth;

  const pushTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  };

  for (let i = 0; i < teeth; i++) {
    const aMid = i * step;
    const a1 = aMid - 0.36 * step;
    const a2 = aMid + 0.36 * step;
    const zBase = -thickness / 2;
    const zTip = zBase - toothHeight;

    const rMid = rInner + toothDepth * 0.5;
    const o1 = new THREE.Vector3(Math.cos(a1) * rOuter, Math.sin(a1) * rOuter, zBase);
    const o2 = new THREE.Vector3(Math.cos(a2) * rOuter, Math.sin(a2) * rOuter, zBase);
    const i1 = new THREE.Vector3(Math.cos(a1) * rInner, Math.sin(a1) * rInner, zBase);
    const i2 = new THREE.Vector3(Math.cos(a2) * rInner, Math.sin(a2) * rInner, zBase);
    const tO = new THREE.Vector3(Math.cos(aMid) * rOuter, Math.sin(aMid) * rOuter, zTip);
    const tI = new THREE.Vector3(Math.cos(aMid) * rInner, Math.sin(aMid) * rInner, zTip);
    const _rMid = rMid;
    void _rMid;

    // Outer face
    pushTri(o1, o2, tO);
    // Inner face
    pushTri(i2, i1, tI);
    // Left flank
    pushTri(i1, o1, tO);
    pushTri(i1, tO, tI);
    // Right flank
    pushTri(o2, i2, tI);
    pushTri(o2, tI, tO);
  }

  disc.dispose();
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  // Expand into non-indexed normals cleanly
  const nonIndexed = merged.index ? merged.toNonIndexed() : merged;
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

/**
 * Generates the outer beveled bronze boss ring mounted on gears for realistic machining depth.
 */
export function createHubBossGeometry(
  innerR: number,
  outerR: number,
  depth: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 20,
  });
  g.translate(0, 0, -depth / 2);
  g.computeVertexNormals();
  return g;
}

/**
 * Generates a sculpted tapered arrow pointer bar with optional decorative ring eyelet.
 */
export function createPointerBarGeometry(
  length: number,
  tailLen: number,
  baseWidth: number,
  thickness: number
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const tipW = baseWidth * 0.16;
  s.moveTo(-tailLen, -baseWidth * 0.45);
  s.lineTo(-tailLen * 0.35, -baseWidth * 0.72);
  s.lineTo(0, -baseWidth * 0.65);
  s.lineTo(length * 0.84, -baseWidth * 0.34);
  s.lineTo(length, 0);
  s.lineTo(length * 0.84, baseWidth * 0.34);
  s.lineTo(0, baseWidth * 0.65);
  s.lineTo(-tailLen * 0.35, baseWidth * 0.72);
  s.lineTo(-tailLen, baseWidth * 0.45);
  s.lineTo(-tailLen - tipW * 0.4, 0);
  s.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, baseWidth * 0.28, 0, Math.PI * 2, true);
  s.holes.push(hole);

  const g = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 12,
  });
  g.translate(0, 0, -thickness / 2);
  g.computeVertexNormals();
  return g;
}

/**
 * Generates a slotted radial spiral pointer bar so the sliding stylus carriage rides visibly in the groove.
 */
export function createSlottedSpiralBarGeometry(
  rInner: number,
  rOuter: number,
  barWidth: number,
  thickness: number
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  const hw = barWidth / 2;
  s.moveTo(-1.05, -hw * 0.7);
  s.lineTo(0, -hw * 1.15);
  s.lineTo(rOuter + 0.55, -hw * 0.9);
  s.lineTo(rOuter + 0.85, 0);
  s.lineTo(rOuter + 0.55, hw * 0.9);
  s.lineTo(0, hw * 1.15);
  s.lineTo(-1.05, hw * 0.7);
  s.closePath();

  const slot = new THREE.Path();
  const sw = hw * 0.34;
  slot.moveTo(rInner - 0.15, -sw);
  slot.lineTo(rOuter + 0.15, -sw);
  slot.lineTo(rOuter + 0.15, sw);
  slot.lineTo(rInner - 0.15, sw);
  slot.closePath();
  s.holes.push(slot);

  const bore = new THREE.Path();
  bore.absarc(0, 0, 0.22, 0, Math.PI * 2, true);
  s.holes.push(bore);

  const g = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 1,
    curveSegments: 10,
  });
  g.translate(0, 0, -thickness / 2);
  g.computeVertexNormals();
  return g;
}
