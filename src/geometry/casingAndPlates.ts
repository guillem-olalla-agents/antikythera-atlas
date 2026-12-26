/**
 * Builds the cedar wooden casing, hinged doors, main bronze frame plate with
 * bearing collars and corner pillars, front dial/calendar rings/parapegma plates,
 * and rear Metonic/Saros spiral plates with telescopic sliding pointers.
 */

import * as THREE from 'three';
import { AXES, CASING_OUTER, SPIRAL_SPECS, Z_PLANES } from '../data/gearLayout';
import {
  createBackPlateTexture,
  createEgyptianRingTexture,
  createInscriptionTexture,
  createZodiacPlateTexture,
  type MaterialMaps,
} from './textures';
import { createPointerBarGeometry, createSlottedSpiralBarGeometry } from './gearGeometry';

export interface MaterialFactory {
  makeBronze: (tint?: number, roughness?: number, metalness?: number) => THREE.MeshStandardMaterial;
  makeDarkBronze: () => THREE.MeshStandardMaterial;
  makeSteelOrSilver: () => THREE.MeshStandardMaterial;
  makeWood: () => THREE.MeshStandardMaterial;
  makeDialPlate: (map: THREE.Texture) => THREE.MeshStandardMaterial;
}

export function tagPart(obj: THREE.Object3D, partId: string) {
  obj.userData.partId = partId;
  obj.traverse((child) => {
    child.userData.partId = partId;
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function buildWoodenCase(mf: MaterialFactory): THREE.Group {
  const g = new THREE.Group();
  const W = CASING_OUTER.width;
  const H = CASING_OUTER.height;
  const D = CASING_OUTER.depth;
  const t = 0.85; // wall thickness cm
  const woodMat = mf.makeWood();
  const trimMat = mf.makeDarkBronze();

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(t, H, D), woodMat);
  leftWall.position.set(-W / 2 + t / 2, 0, -0.15);
  g.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(t, H, D), woodMat);
  rightWall.position.set(W / 2 - t / 2, 0, -0.15);
  g.add(rightWall);

  const topWall = new THREE.Mesh(new THREE.BoxGeometry(W - t * 2, t, D), woodMat);
  topWall.position.set(0, H / 2 - t / 2, -0.15);
  g.add(topWall);

  const botWall = new THREE.Mesh(new THREE.BoxGeometry(W - t * 2, t, D), woodMat);
  botWall.position.set(0, -H / 2 + t / 2, -0.15);
  g.add(botWall);

  // Brass corner brackets (front & back corners)
  const bracketGeo = new THREE.BoxGeometry(1.5, 1.5, 0.2);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const b = new THREE.Mesh(bracketGeo, trimMat);
        b.position.set(sx * (W / 2 - 0.72), sy * (H / 2 - 0.72), sz * (D / 2) - 0.15);
        g.add(b);
      }
    }
  }

  // Brass input shaft bushing on right wall (+X) aligned with a1
  const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 1.2, 24), mf.makeBronze(0xd8aa5c));
  bushing.rotation.z = Math.PI / 2;
  bushing.position.set(W / 2 - 0.1, 0, 1.63);
  g.add(bushing);

  // Hinges along left edge (-X)
  for (const hy of [-10, 0, 10]) {
    for (const hz of [Z_PLANES.frontDoor - 0.05, Z_PLANES.backDoor + 0.05]) {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.2, 12), trimMat);
      hinge.position.set(-W / 2 + 0.15, hy, hz);
      g.add(hinge);
    }
  }

  tagPart(g, 'wooden-case');
  return g;
}

export function buildDoor(
  side: 'front' | 'back',
  mf: MaterialFactory
): { group: THREE.Group; hingePivot: THREE.Group } {
  const outer = new THREE.Group();
  const W = CASING_OUTER.width;
  const H = CASING_OUTER.height;
  const zPos = side === 'front' ? Z_PLANES.frontDoor : Z_PLANES.backDoor;

  // Pivot around left edge so door swings open realistically!
  const hingePivot = new THREE.Group();
  hingePivot.position.set(-W / 2 + 0.15, 0, zPos);

  const woodMat = mf.makeWood();
  const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(W - 0.2, H - 0.2, 0.45), woodMat);
  doorMesh.position.set(W / 2 - 0.15, 0, 0);
  hingePivot.add(doorMesh);

  // Inset engraved Greek inscription plaque on interior face
  const title = side === 'front' ? 'ΠΕΡΙ ΚΟΣΜΟΥ · ΠΛΑΝΗΤΑΙ' : 'ΕΓΧΕΙΡΙΔΙΟΝ · ΣΠΕΙΡΑΙ';
  const lines =
    side === 'front'
      ? [
          'Α. ΕΡΜΗΣ — 46 ΕΤΗ, 145 ΣΥΝΟΔΟΙ',
          'Β. ΑΦΡΟΔΙΤΗ — 462 ΕΤΗ, 289 ΣΥΝΟΔΟΙ',
          'Γ. ΑΡΗΣ — 79 ΕΤΗ, 42 ΠΕΡΙΟΔΟΙ',
          'Δ. ΖΕΥΣ — 71 ΕΤΗ, 6 ΠΕΡΙΟΔΟΙ',
          'Ε. ΚΡΟΝΟΣ — 442 ΕΤΗ, 15 ΠΕΡΙΟΔΟΙ',
          'ΖΩΔΙΑΚΟΣ ΚΑΙ ΑΙΓΥΠΤΙΑΚΟΝ ΕΤΟΣ ΤΞΕ',
          'ΠΡΟΓΝΩΣΙΣ ΗΛΙΟΥ ΚΑΙ ΣΕΛΗΝΗΣ',
        ]
      : [
          'ΑΝΩ ΣΠΕΙΡΑ : ΜΕΤΩΝΙΚΟΣ ΚΥΚΛΟΣ',
          'ΡΕ = 19 ΕΤΗ · ΣΛΕ = 235 ΜΗΝΕΣ',
          'ΟΛΥΜΠΙΑΣ · ΠΥΘΙΑ · ΝΕΜΕΑ · ΙΣΘΜΙΑ',
          'ΚΑΤΩ ΣΠΕΙΡΑ : ΣΑΡΟΣ ΕΚΛΕΙΨΕΙΣ',
          'ΣΚΓ = 223 ΜΗΝΕΣ · Η = ΗΛΙΟΣ · Σ = ΣΕΛΗΝΗ',
          'ΕΞΕΛΙΓΜΟΣ : 0 · Η (+8Ω) · ΙΣ (+16Ω)',
          'ΑΠΟΣΤΑΣΙΣ ΕΠΙ ΤΟΥ ΠΕΙΡΟΥ Κ1 - Κ2',
        ];
  const tex = createInscriptionTexture(title, lines, 1024, 1536, 'wood');
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 2.2, H - 3.6),
    mf.makeDialPlate(tex)
  );
  if (side === 'front') {
    plaque.rotation.y = Math.PI;
    plaque.position.set(W / 2 - 0.15, 0, -0.24);
  } else {
    plaque.position.set(W / 2 - 0.15, 0, 0.24);
  }
  hingePivot.add(plaque);

  // Outer brass handle ring
  const knob = new THREE.Mesh(
    new THREE.TorusGeometry(0.65, 0.12, 10, 20),
    mf.makeBronze(0xd8aa5c)
  );
  knob.position.set(W - 1.5, 0, side === 'front' ? 0.32 : -0.32);
  hingePivot.add(knob);

  outer.add(hingePivot);
  tagPart(outer, side === 'front' ? 'front-door' : 'back-door');
  return { group: outer, hingePivot };
}

export function buildMainPlate(mf: MaterialFactory): THREE.Group {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  const hw = 7.65;
  const hh = 14.3;
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, hh);
  s.lineTo(-hw, hh);
  s.closePath();

  // Authentic inspection apertures so internal gears peek gracefully through
  const apertures: Array<[number, number, number, number]> = [
    [-6.1, 8.8, 3.2, 3.5],
    [3.0, 9.6, 3.1, 2.7],
    [-6.2, -11.4, 3.6, 2.6],
    [3.2, -11.4, 3.3, 2.6],
  ];
  for (const [x, y, w, h] of apertures) {
    const hole = new THREE.Path();
    hole.moveTo(x, y);
    hole.lineTo(x + w, y);
    hole.lineTo(x + w, y + h);
    hole.lineTo(x, y + h);
    hole.closePath();
    s.holes.push(hole);
  }

  // Central bore holes for major shafts
  for (const id of ['B', 'E', 'N', 'G', 'M', 'L', 'C', 'D', 'F'] as const) {
    const hole = new THREE.Path();
    hole.absarc(AXES[id].x, AXES[id].y, id === 'B' ? 0.48 : 0.24, 0, Math.PI * 2, true);
    s.holes.push(hole);
  }

  const plateGeo = new THREE.ExtrudeGeometry(s, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  plateGeo.translate(0, 0, -0.11);
  const plate = new THREE.Mesh(plateGeo, mf.makeBronze(0xa67c3e, 0.42, 0.85));
  g.add(plate);

  // Raised bronze bearing collars
  const collarMat = mf.makeDarkBronze();
  for (const id of ['B', 'C', 'D', 'E', 'F', 'G', 'L', 'M', 'N'] as const) {
    const r = id === 'B' ? 0.68 : 0.38;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.12, 0.36, 20), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(AXES[id].x, AXES[id].y, 0);
    g.add(collar);
  }

  tagPart(g, 'main-plate');
  return g;
}

export function buildCornerPillars(mf: MaterialFactory): THREE.Group {
  const g = new THREE.Group();
  const mat = mf.makeBronze(0xc79447, 0.34, 0.9);
  const cotterMat = mf.makeDarkBronze();
  const len = Z_PLANES.frontDial - Z_PLANES.backDial + 0.55;
  const zCenter = (Z_PLANES.frontDial + Z_PLANES.backDial) / 2;

  for (const sx of [-6.95, 6.95]) {
    for (const sy of [-13.5, 13.5]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, len, 18), mat);
      pillar.rotation.x = Math.PI / 2;
      pillar.position.set(sx, sy, zCenter);
      g.add(pillar);

      // Decorative turned collars & cotter pins at front and back ends
      for (const cz of [Z_PLANES.frontDial + 0.18, Z_PLANES.backDial - 0.18]) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.16, 16), cotterMat);
        cap.rotation.x = Math.PI / 2;
        cap.position.set(sx, sy, cz);
        g.add(cap);

        const pin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.08), mat);
        pin.position.set(sx, sy, cz + (cz > 0 ? 0.14 : -0.14));
        pin.rotation.z = 0.25;
        g.add(pin);
      }
    }
  }

  tagPart(g, 'corner-pillars');
  return g;
}

export function buildFrontDials(
  mf: MaterialFactory,
  _maps: MaterialMaps
): {
  zodiacGroup: THREE.Group;
  egyptianRingGroup: THREE.Group;
  parapegmaGroup: THREE.Group;
} {
  // 1. Fixed Zodiac plate (outer square bezel plate with circular aperture exposing planetary Cosmos!)
  const zodiacGroup = new THREE.Group();
  zodiacGroup.position.z = Z_PLANES.frontDial;

  const baseShape = new THREE.Shape();
  baseShape.moveTo(-7.65, -7.65);
  baseShape.lineTo(7.65, -7.65);
  baseShape.lineTo(7.65, 7.65);
  baseShape.lineTo(-7.65, 7.65);
  baseShape.closePath();

  const innerHole = new THREE.Path();
  innerHole.absarc(0, 0, 5.42, 0, Math.PI * 2, true);
  baseShape.holes.push(innerHole);

  const bezelGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
    curveSegments: 64,
  });
  bezelGeo.translate(0, 0, -0.1);
  zodiacGroup.add(new THREE.Mesh(bezelGeo, mf.makeDarkBronze()));

  // Engraved Zodiac scale ring mapped with crisp 2048px CanvasTexture
  const zodTex = createZodiacPlateTexture();
  const zodRingGeo = new THREE.RingGeometry(5.42, 7.25, 96, 1);
  // Remap UVs so outer radius 7.25 aligns directly with texture radius 0.485
  remapRingUVs(zodRingGeo, 7.25, 0.485);
  const zodRing = new THREE.Mesh(zodRingGeo, mf.makeDialPlate(zodTex));
  zodRing.position.z = 0.125;
  zodiacGroup.add(zodRing);

  // Subtle decorative brass inner lip framing the open Cosmos pit
  const lip = new THREE.Mesh(
    new THREE.TorusGeometry(5.42, 0.11, 12, 72),
    mf.makeBronze(0xdcb060, 0.28, 0.92)
  );
  lip.position.z = 0.12;
  zodiacGroup.add(lip);

  tagPart(zodiacGroup, 'zodiac-ring');

  // 2. Separate rotating 365-day Egyptian Calendar Ring
  const egyptianRingGroup = new THREE.Group();
  egyptianRingGroup.position.z = Z_PLANES.frontDial + 0.16;

  const egTex = createEgyptianRingTexture();
  const egGeo = new THREE.RingGeometry(7.2, 8.2, 96, 1);
  remapRingUVs(egGeo, 8.2, 0.49);
  const egFace = new THREE.Mesh(egGeo, mf.makeDialPlate(egTex));
  egFace.position.z = 0.1;
  egyptianRingGroup.add(egFace);

  // Solid brass ring backing thickness
  const egShape = new THREE.Shape();
  egShape.absarc(0, 0, 8.22, 0, Math.PI * 2, false);
  const egHole = new THREE.Path();
  egHole.absarc(0, 0, 7.2, 0, Math.PI * 2, true);
  egShape.holes.push(egHole);
  const egBody = new THREE.ExtrudeGeometry(egShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
    curveSegments: 64,
  });
  egBody.translate(0, 0, -0.05);
  egyptianRingGroup.add(new THREE.Mesh(egBody, mf.makeBronze(0xc7964a, 0.34, 0.88)));

  tagPart(egyptianRingGroup, 'egyptian-calendar-ring');

  // 3. Upper & Lower Parapegma Star Almanac Bronze Plaques
  const parapegmaGroup = new THREE.Group();
  parapegmaGroup.position.z = Z_PLANES.frontDial;

  const topTex = createInscriptionTexture(
    'ΠΑΡΑΠΗΓΜΑ ΕΑΡΟΣ ΚΑΙ ΘΕΡΟΥΣ',
    [
      'Α : ΚΡΙΟΥ ΕΠΙΤΟΛΗ — Spring equinox',
      'Γ : ΠΛΕΙΑΔΕΣ ΕΠΙΤΕΛΛΟΥΣΙ — Pleiades rise',
      'Δ : ΥΑΔΕΣ ΕΠΙΤΕΛΛΟΥΣΙ — Hyades rise',
      'Ε : ΤΡΟΠΑΙ ΘΕΡΙΝΑΙ — Summer solstice',
      'Ζ : ΚΥΩΝ ΕΠΙΤΕΛΛΕΙ — Sirius rises',
    ],
    1024,
    460,
    'bronze'
  );
  const botTex = createInscriptionTexture(
    'ΠΑΡΑΠΗΓΜΑ ΦΘΙΝΟΠΩΡΟΥ ΚΑΙ ΧΕΙΜΩΝΟΣ',
    [
      'Κ : ΑΡΚΤΟΥΡΟΣ ΕΠΙΤΕΛΛΕΙ — Arcturus rises',
      'Μ : ΙΣΗΜΕΡΙΑ ΦΘΙΝΟΠΩΡΙΝΗ — Autumn equinox',
      'Ξ : ΠΛΕΙΑΔΕΣ ΔΥΝΟΥΣΙ — Pleiades set',
      'Π : ΩΡΙΩΝ ΔΥΝΕΙ — Orion sets',
      'Σ : ΤΡΟΠΑΙ ΧΕΙΜΕΡΙΝΑΙ — Winter solstice',
    ],
    1024,
    460,
    'bronze'
  );

  for (const [tex, yPos] of [
    [topTex, 11.4],
    [botTex, -11.4],
  ] as const) {
    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(15.3, 6.2, 0.2),
      mf.makeDarkBronze()
    );
    backing.position.set(0, yPos, 0);
    parapegmaGroup.add(backing);

    const face = new THREE.Mesh(new THREE.PlaneGeometry(14.8, 5.7), mf.makeDialPlate(tex));
    face.position.set(0, yPos, 0.12);
    parapegmaGroup.add(face);
  }
  tagPart(parapegmaGroup, 'parapegma-plates');

  return { zodiacGroup, egyptianRingGroup, parapegmaGroup };
}

function remapRingUVs(geo: THREE.RingGeometry, maxRadius: number, uvRadius: number) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, 0.5 + (x / maxRadius) * uvRadius, 0.5 + (y / maxRadius) * uvRadius);
  }
  uv.needsUpdate = true;
}

export interface BackDialHandles {
  metonicDialGroup: THREE.Group;
  metonicPointerGroup: THREE.Group;
  metonicFollower: THREE.Group;
  olympiadDialGroup: THREE.Group;
  olympiadPointer: THREE.Group;
  callippicDialGroup: THREE.Group;
  callippicPointer: THREE.Group;
  sarosDialGroup: THREE.Group;
  sarosPointerGroup: THREE.Group;
  sarosFollower: THREE.Group;
  exeligmosDialGroup: THREE.Group;
  exeligmosPointer: THREE.Group;
}

export function buildBackDials(mf: MaterialFactory): BackDialHandles {
  const plateW = 13.2;
  const plateH = 13.2;

  // Upper Metonic Dial Plate
  const metonicDialGroup = new THREE.Group();
  metonicDialGroup.position.set(AXES.N.x, AXES.N.y, Z_PLANES.backDial);
  const mBack = new THREE.Mesh(new THREE.BoxGeometry(plateW, plateH, 0.18), mf.makeDarkBronze());
  metonicDialGroup.add(mBack);
  const mFace = new THREE.Mesh(
    new THREE.PlaneGeometry(plateW, plateH),
    mf.makeDialPlate(createBackPlateTexture('metonic'))
  );
  mFace.rotation.y = Math.PI;
  mFace.position.z = -0.105;
  metonicDialGroup.add(mFace);
  tagPart(metonicDialGroup, 'metonic-dial');

  // Lower Saros Dial Plate
  const sarosDialGroup = new THREE.Group();
  sarosDialGroup.position.set(AXES.G.x, AXES.G.y, Z_PLANES.backDial);
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(plateW, plateH, 0.18), mf.makeDarkBronze());
  sarosDialGroup.add(sBack);
  const sFace = new THREE.Mesh(
    new THREE.PlaneGeometry(plateW, plateH),
    mf.makeDialPlate(createBackPlateTexture('saros'))
  );
  sFace.rotation.y = Math.PI;
  sFace.position.z = -0.105;
  sarosDialGroup.add(sFace);
  tagPart(sarosDialGroup, 'saros-dial');

  // Metonic telescopic slotted pointer & sliding follower pin
  const metonicPointerGroup = new THREE.Group();
  metonicPointerGroup.position.set(AXES.N.x, AXES.N.y, Z_PLANES.backDial - 0.34);
  const mBar = new THREE.Mesh(
    createSlottedSpiralBarGeometry(
      SPIRAL_SPECS.metonic.rInner,
      SPIRAL_SPECS.metonic.rOuter,
      0.72,
      0.16
    ),
    mf.makeBronze(0xdfb365, 0.28, 0.92)
  );
  // Pointer bar lies along local +X; initial spiral startAngle = PI/2 so rotate +PI/2
  metonicPointerGroup.add(mBar);
  const mCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.48, 0.32, 20),
    mf.makeDarkBronze()
  );
  mCap.rotation.x = Math.PI / 2;
  metonicPointerGroup.add(mCap);

  const metonicFollower = new THREE.Group();
  const mCollar = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.92, 0.28),
    mf.makeBronze(0xffe09a, 0.22, 0.95)
  );
  const mPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.46, 16),
    new THREE.MeshStandardMaterial({ color: 0x52c47b, metalness: 0.7, roughness: 0.25, emissive: 0x163822 })
  );
  mPin.rotation.x = Math.PI / 2;
  mPin.position.z = 0.08;
  metonicFollower.add(mCollar, mPin);
  metonicFollower.position.x = SPIRAL_SPECS.metonic.rInner;
  metonicPointerGroup.add(metonicFollower);
  tagPart(metonicPointerGroup, 'metonic-pointer');

  // Saros telescopic slotted pointer & sliding follower pin
  const sarosPointerGroup = new THREE.Group();
  sarosPointerGroup.position.set(AXES.G.x, AXES.G.y, Z_PLANES.backDial - 0.34);
  const sBar = new THREE.Mesh(
    createSlottedSpiralBarGeometry(
      SPIRAL_SPECS.saros.rInner,
      SPIRAL_SPECS.saros.rOuter,
      0.72,
      0.16
    ),
    mf.makeBronze(0xdfb365, 0.28, 0.92)
  );
  sarosPointerGroup.add(sBar);
  const sCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.48, 0.32, 20),
    mf.makeDarkBronze()
  );
  sCap.rotation.x = Math.PI / 2;
  sarosPointerGroup.add(sCap);

  const sarosFollower = new THREE.Group();
  const sCollar = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.92, 0.28),
    mf.makeBronze(0xffd088, 0.22, 0.95)
  );
  const sPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.46, 16),
    new THREE.MeshStandardMaterial({ color: 0xe87a4a, metalness: 0.65, roughness: 0.22, emissive: 0x451a0a })
  );
  sPin.rotation.x = Math.PI / 2;
  sPin.position.z = 0.08;
  sarosFollower.add(sCollar, sPin);
  sarosFollower.position.x = SPIRAL_SPECS.saros.rInner;
  sarosPointerGroup.add(sarosFollower);
  tagPart(sarosPointerGroup, 'saros-pointer');

  // Nested subsidiary dial bezels & rotating hands
  const makeSubDialHand = (
    partId: string,
    axis: { x: number; y: number },
    handLen: number,
    ringR: number,
    accentColor: number
  ) => {
    const dialGroup = new THREE.Group();
    dialGroup.position.set(axis.x, axis.y, Z_PLANES.backDial - 0.16);
    const bezel = new THREE.Mesh(
      new THREE.TorusGeometry(ringR, 0.075, 10, 48),
      mf.makeBronze(0xd8a856, 0.3, 0.92)
    );
    dialGroup.add(bezel);

    const handPivot = new THREE.Group();
    handPivot.position.z = -0.11;
    const hand = new THREE.Mesh(
      createPointerBarGeometry(handLen, 0.36, 0.26, 0.1),
      mf.makeBronze(accentColor, 0.25, 0.94)
    );
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.18, 16), mf.makeDarkBronze());
    boss.rotation.x = Math.PI / 2;
    handPivot.add(hand, boss);
    dialGroup.add(handPivot);
    tagPart(dialGroup, partId);
    return { dialGroup, handPivot };
  };

  const olympiad = makeSubDialHand('olympiad-dial', AXES.O, 1.15, 1.33, 0xffe092);
  const callippic = makeSubDialHand('callippic-dial', AXES.Q, 1.1, 1.27, 0xd8b46e);
  const exeligmos = makeSubDialHand('exeligmos-dial', AXES.I, 1.15, 1.33, 0xff9a62);

  return {
    metonicDialGroup,
    metonicPointerGroup,
    metonicFollower,
    olympiadDialGroup: olympiad.dialGroup,
    olympiadPointer: olympiad.handPivot,
    callippicDialGroup: callippic.dialGroup,
    callippicPointer: callippic.handPivot,
    sarosDialGroup,
    sarosPointerGroup,
    sarosFollower,
    exeligmosDialGroup: exeligmos.dialGroup,
    exeligmosPointer: exeligmos.handPivot,
  };
}
