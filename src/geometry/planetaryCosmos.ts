/**
 * Builds the Freeth et al. (2021) Front Cosmos planetary epicyclic assembly,
 * coaxial display tubes, Mean Sun pointer, True Moon pointer with miniature
 * 90-degree differential & rotating half-silvered Moon phase sphere,
 * Draconic Lunar Node ("Dragon Hand"), and right-side Hand Crank.
 */

import * as THREE from 'three';
import { Z_PLANES } from '../data/gearLayout';
import { createCrownGearGeometry, createPointerBarGeometry, createSpurGearGeometry } from './gearGeometry';
import { tagPart, type MaterialFactory } from './casingAndPlates';
import type { MaterialMaps } from './textures';

export interface PlanetNodeHandle {
  id: 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn';
  armPivot: THREE.Group;
  ringPivot: THREE.Group;
  bead: THREE.Mesh;
  radius: number;
  baseColor: number;
}

export interface CosmosHandles {
  group: THREE.Group;
  planets: PlanetNodeHandle[];
  frontGears: THREE.Group[];
  sunPointerGroup: THREE.Group;
  moonPointerGroup: THREE.Group;
  moonSphereGroup: THREE.Group;
  moonSphereMesh: THREE.Mesh;
  moonDiffGear: THREE.Mesh;
  draconicPointerGroup: THREE.Group;
}

const PLANET_VISUALS: Array<{
  id: PlanetNodeHandle['id'];
  orbitR: number;
  zLayer: number;
  beadR: number;
  color: number;
  metalness: number;
  roughness: number;
  emissive: number;
  saturnRing?: boolean;
}> = [
  { id: 'mercury', orbitR: 1.55, zLayer: 2.38, beadR: 0.16, color: 0xb7c2d0, metalness: 0.85, roughness: 0.25, emissive: 0x1a2029 },
  { id: 'venus', orbitR: 2.25, zLayer: 2.46, beadR: 0.22, color: 0xf0d58a, metalness: 0.65, roughness: 0.2, emissive: 0x2a200a },
  { id: 'mars', orbitR: 3.05, zLayer: 2.54, beadR: 0.2, color: 0xc84b31, metalness: 0.25, roughness: 0.4, emissive: 0x2b0b05 },
  { id: 'jupiter', orbitR: 3.85, zLayer: 2.62, beadR: 0.28, color: 0xd9b08c, metalness: 0.2, roughness: 0.42, emissive: 0x22170e },
  { id: 'saturn', orbitR: 4.65, zLayer: 2.7, beadR: 0.24, color: 0x7f8894, metalness: 0.55, roughness: 0.35, emissive: 0x12151a, saturnRing: true },
];

export function buildCosmosAndPointers(
  mf: MaterialFactory,
  maps: MaterialMaps
): CosmosHandles {
  const group = new THREE.Group();

  // Dark recessed backing plate inside Cosmos aperture so gleaming planetary rings pop cleanly!
  const cosmosBack = new THREE.Mesh(
    new THREE.CircleGeometry(5.38, 64),
    new THREE.MeshStandardMaterial({
      color: 0x131720,
      metalness: 0.45,
      roughness: 0.65,
      transparent: true,
      opacity: 0.9,
    })
  );
  cosmosBack.position.z = 1.98;
  group.add(cosmosBack);

  // Subtle brass concentric ecliptic guide circles engraved in the dark Cosmos floor
  const guideMat = mf.makeBronze(0x8e6b38, 0.45, 0.78);
  for (const pv of PLANET_VISUALS) {
    const gRing = new THREE.Mesh(new THREE.TorusGeometry(pv.orbitR, 0.025, 8, 64), guideMat);
    gRing.position.z = 2.02;
    group.add(gRing);
  }

  // Earth central turquoise/obsidian globe sitting right on the Cosmos center boss
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 24, 24),
    new THREE.MeshStandardMaterial({
      color: 0x2d6a7a,
      metalness: 0.35,
      roughness: 0.35,
      emissive: 0x0a1e26,
    })
  );
  earth.position.z = 2.86;
  group.add(earth);
  const earthCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.06, 10, 28),
    mf.makeBronze(0xd8a856, 0.3, 0.92)
  );
  earthCollar.position.z = 2.86;
  group.add(earthCollar);

  // Compact Freeth 2021 epicyclic gear nest tucked behind Cosmos plate (z = 1.15 .. 1.88)
  const frontGears: THREE.Group[] = [];
  const frontStackSpecs = [
    { teeth: 63, z: 1.24, color: 0xb185db },
    { teeth: 54, z: 1.4, color: 0x9c72c9 },
    { teeth: 46, z: 1.56, color: 0x8962b6 },
    { teeth: 38, z: 1.72, color: 0x7653a3 },
  ];
  for (const fs of frontStackSpecs) {
    const fg = new THREE.Group();
    fg.position.z = fs.z;
    const gear = new THREE.Mesh(
      createSpurGearGeometry({
        id: `fp-${fs.teeth}`,
        axis: 'B',
        teeth: fs.teeth,
        module: 0.048,
        z: fs.z,
        thickness: 0.11,
        spokes: 4,
        trainColor: fs.color,
        boreRadius: 0.48,
        explodeZ: 5.1,
      }),
      mf.makeBronze(0xc79253, 0.35, 0.88)
    );
    fg.add(gear);
    // Miniature planetary epicycle satellite pinions riding on the nest
    const sat = new THREE.Mesh(
      createSpurGearGeometry({
        id: `fs-${fs.teeth}`,
        axis: 'B',
        teeth: 18,
        module: 0.045,
        z: 0,
        thickness: 0.11,
        spokes: 0,
        trainColor: fs.color,
        boreRadius: 0.12,
        explodeZ: 5.1,
      }),
      mf.makeBronze(0xdfb365, 0.3, 0.9)
    );
    sat.position.x = (fs.teeth * 0.048) / 2 + 0.4;
    fg.add(sat);
    group.add(fg);
    frontGears.push(fg);
  }

  // Coaxial hollow nested display tubes along B
  const tubeMat = mf.makeBronze(0xb3833f, 0.32, 0.92);
  for (let i = 0; i < 4; i++) {
    const r = 0.24 + i * 0.08;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2.2 - i * 0.25, 20, 1, true), tubeMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.z = 1.95 + i * 0.15;
    group.add(tube);
  }

  // Five concentric rotating planetary rings + sculpted arms + distinct spherelets
  const planets: PlanetNodeHandle[] = [];
  for (const pv of PLANET_VISUALS) {
    const ringPivot = new THREE.Group();
    ringPivot.position.z = pv.zLayer;

    const carrierRing = new THREE.Mesh(
      new THREE.TorusGeometry(pv.orbitR, 0.06, 10, 64),
      mf.makeBronze(0xc79547, 0.3, 0.9)
    );
    ringPivot.add(carrierRing);

    const armPivot = new THREE.Group();
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(pv.orbitR - 0.1, 0.09, 0.05),
      mf.makeBronze(0xb8843b, 0.35, 0.88)
    );
    arm.position.set(pv.orbitR / 2, 0, -0.05);
    armPivot.add(arm);

    const beadMat = new THREE.MeshStandardMaterial({
      color: pv.color,
      metalness: pv.metalness,
      roughness: pv.roughness,
      emissive: pv.emissive,
    });
    const bead = new THREE.Mesh(new THREE.SphereGeometry(pv.beadR, 20, 20), beadMat);
    bead.position.set(pv.orbitR, 0, 0.14);
    armPivot.add(bead);

    if (pv.saturnRing) {
      const sRing = new THREE.Mesh(
        new THREE.TorusGeometry(pv.beadR * 1.55, 0.03, 8, 24),
        mf.makeBronze(0xdcb060, 0.28, 0.92)
      );
      sRing.position.copy(bead.position);
      sRing.rotation.x = Math.PI * 0.36;
      armPivot.add(sRing);
    }

    ringPivot.add(armPivot);
    group.add(ringPivot);

    planets.push({
      id: pv.id,
      armPivot,
      ringPivot,
      bead,
      radius: pv.orbitR,
      baseColor: pv.color,
    });
  }

  tagPart(group, 'cosmos-planets');

  // Mean Sun Pointer with radiating golden medallion
  const sunPointerGroup = new THREE.Group();
  sunPointerGroup.position.z = Z_PLANES.frontDial + 0.56;
  const sunBar = new THREE.Mesh(
    createPointerBarGeometry(7.95, 1.35, 0.34, 0.12),
    mf.makeBronze(0xf0c259, 0.2, 0.96)
  );
  sunPointerGroup.add(sunBar);
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 24, 24),
    new THREE.MeshStandardMaterial({
      color: 0xf7c948,
      metalness: 0.92,
      roughness: 0.14,
      emissive: 0x5c3806,
    })
  );
  sunDisc.scale.set(1, 1, 0.45);
  sunDisc.position.set(5.45, 0, 0.08);
  sunPointerGroup.add(sunDisc);
  // 8 solar rays
  for (let i = 0; i < 8; i++) {
    const ray = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 6), mf.makeBronze(0xffda75, 0.2, 0.95));
    const a = (i / 8) * Math.PI * 2;
    ray.position.set(5.45 + Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.08);
    ray.rotation.z = a - Math.PI / 2;
    sunPointerGroup.add(ray);
  }
  tagPart(sunPointerGroup, 'sun-pointer');

  // True Moon Pointer Arm
  const moonPointerGroup = new THREE.Group();
  moonPointerGroup.position.z = Z_PLANES.frontDial + 0.86;
  const moonBar = new THREE.Mesh(
    createPointerBarGeometry(7.35, 1.15, 0.3, 0.12),
    mf.makeBronze(0xcad4e0, 0.24, 0.94)
  );
  moonPointerGroup.add(moonBar);
  const moonCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.24, 18),
    mf.makeDarkBronze()
  );
  moonCollar.rotation.x = Math.PI / 2;
  moonPointerGroup.add(moonCollar);
  tagPart(moonPointerGroup, 'moon-pointer');

  // Miniature r1 Moon Phase Differential & Rotating Half-Silvered Sphere
  const moonSphereGroup = new THREE.Group();
  moonSphereGroup.position.z = Z_PLANES.frontDial + 0.86;
  const cradle = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.06, 10, 24),
    mf.makeBronze(0xd8a856, 0.28, 0.92)
  );
  cradle.position.set(4.1, 0, 0.24);
  cradle.rotation.y = Math.PI / 2;
  moonSphereGroup.add(cradle);

  const moonSphereMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 32, 24),
    new THREE.MeshStandardMaterial({
      map: maps.moonPhaseMap,
      metalness: 0.6,
      roughness: 0.28,
    })
  );
  moonSphereMesh.position.set(4.1, 0, 0.24);
  moonSphereGroup.add(moonSphereMesh);

  // Miniature 90-degree contrate gear driving Moon sphere along radial rod
  const moonDiffGear = new THREE.Mesh(
    createCrownGearGeometry(18, 0.045, 0.1, 0.08),
    mf.makeBronze(0xdfb365, 0.28, 0.94)
  );
  moonDiffGear.position.set(3.25, 0, 0.24);
  moonDiffGear.rotation.y = Math.PI / 2;
  moonSphereGroup.add(moonDiffGear);

  const radialRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 3.6, 10),
    mf.makeSteelOrSilver()
  );
  radialRod.rotation.z = Math.PI / 2;
  radialRod.position.set(2.05, 0, 0.24);
  moonSphereGroup.add(radialRod);
  tagPart(moonSphereGroup, 'r1-phase-sphere');

  // Draconic Lunar Node ("Dragon Hand")
  const draconicPointerGroup = new THREE.Group();
  draconicPointerGroup.position.z = Z_PLANES.frontDial + 0.34;
  const dragBar = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 0.14, 0.08),
    mf.makeBronze(0x7c6244, 0.38, 0.86)
  );
  draconicPointerGroup.add(dragBar);
  const head = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.65, 6),
    mf.makeBronze(0xe87a4a, 0.28, 0.88)
  );
  head.position.set(5.95, 0, 0.02);
  head.rotation.z = -Math.PI / 2;
  draconicPointerGroup.add(head);
  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.55, 5),
    mf.makeBronze(0x52808b, 0.32, 0.86)
  );
  tail.position.set(-5.9, 0, 0.02);
  tail.rotation.z = Math.PI / 2;
  draconicPointerGroup.add(tail);
  tagPart(draconicPointerGroup, 'draconic-pointer');

  return {
    group,
    planets,
    frontGears,
    sunPointerGroup,
    moonPointerGroup,
    moonSphereGroup,
    moonSphereMesh,
    moonDiffGear,
    draconicPointerGroup,
  };
}

export function buildHandCrank(mf: MaterialFactory): {
  root: THREE.Group;
  spinPivot: THREE.Group;
} {
  const root = new THREE.Group();
  // Aligned precisely with crown gear a1 shaft along +X at (y=0, z=1.63)
  root.position.set(9.35, 0, 1.63);

  const spinPivot = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 4.1, 18),
    mf.makeSteelOrSilver()
  );
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = -1.35;
  spinPivot.add(shaft);

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.42, 18),
    mf.makeDarkBronze()
  );
  collar.rotation.z = Math.PI / 2;
  collar.position.x = 0.72;
  spinPivot.add(collar);

  // Crank arm
  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 3.6, 0.48),
    mf.makeBronze(0xd8a856, 0.28, 0.92)
  );
  arm.position.set(0.95, 1.65, 0);
  spinPivot.add(arm);

  // Turned wooden/bronze grip handle
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 2.2, 20),
    mf.makeWood()
  );
  handle.rotation.z = Math.PI / 2;
  handle.position.set(2.1, 3.3, 0);
  spinPivot.add(handle);

  const endCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 14, 14),
    mf.makeBronze(0xdfb365, 0.25, 0.94)
  );
  endCap.position.set(3.2, 3.3, 0);
  spinPivot.add(endCap);

  root.add(spinPivot);
  tagPart(root, 'hand-crank');
  return { root, spinPivot };
}
