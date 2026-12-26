/**
 * Assembles all 56 individually tagged, animated, explodable, and shade-switchable
 * 3D components of the Antikythera Mechanism.
 * Supports 4 visual modes: bronze | patina | xray | blueprint
 * Supports smooth stratigraphic explode factor [0..1] with coaxial arbor guide lines.
 */

import * as THREE from 'three';
import {
  AXES,
  EPICYCLIC,
  GEAR_SPECS,
  SPIRAL_SPECS,
  getGearWorldXY,
  type AxisId,
  type GearSpec,
} from '../data/gearLayout';
import { PARTS_BY_ID, isConfirmedFragment } from '../data/partsCatalog';
import {
  createCrownGearGeometry,
  createHubBossGeometry,
  createSpurGearGeometry,
} from '../geometry/gearGeometry';
import {
  buildBackDials,
  buildCornerPillars,
  buildFrontDials,
  buildMainPlate,
  buildWoodenCase,
  buildDoor,
  tagPart,
  type BackDialHandles,
  type MaterialFactory,
} from '../geometry/casingAndPlates';
import {
  buildCosmosAndPointers,
  buildHandCrank,
  type CosmosHandles,
} from '../geometry/planetaryCosmos';
import { createSurfaceMaps, type MaterialMaps } from '../geometry/textures';
import type { MechanismState } from '../simulation/kinematics';

export type VisualMode = 'bronze' | 'patina' | 'xray' | 'blueprint';

export interface LayerVisibility {
  casingDoors: boolean;
  doorsOpen: boolean;
  frontPlate: boolean;
  backPlate: boolean;
  planetaryCosmos: boolean;
}

export interface PartHandle {
  id: string;
  root: THREE.Group;
  basePosition: THREE.Vector3;
  explodeOffset: THREE.Vector3;
  spinTarget?: THREE.Object3D;
  trainColor: number;
  isFragment: boolean;
  originalMaterials: Map<THREE.Mesh, THREE.Material>;
  edgeOverlays: THREE.LineSegments[];
}

export class MachineAssembly {
  readonly root = new THREE.Group();
  readonly parts = new Map<string, PartHandle>();
  readonly maps: MaterialMaps;

  private readonly carrierTurntable = new THREE.Group();
  private readonly k1Pivot = new THREE.Group();
  private readonly k2Pivot = new THREE.Group();
  private readonly a1Pivot = new THREE.Group();
  private readonly frontDoorHinge: THREE.Group;
  private readonly backDoorHinge: THREE.Group;
  private readonly crankPivot: THREE.Group;
  private readonly cosmos: CosmosHandles;
  private readonly backDials: BackDialHandles;
  private readonly egyptianRing: THREE.Group;
  private readonly guideLinesGroup = new THREE.Group();
  private readonly shaftStems: THREE.Mesh[] = [];

  private currentMode: VisualMode = 'bronze';
  private explodeFactor = 0;
  private layerVis: LayerVisibility = {
    casingDoors: false,
    doorsOpen: true,
    frontPlate: true,
    backPlate: true,
    planetaryCosmos: true,
  };
  private hoveredPartId: string | null = null;
  private isolatedPartId: string | null = null;
  private isolationNeighbors = new Set<string>();
  private lastDoorAngle = 0;

  // Shared mode materials cache
  private readonly blueprintMat = new THREE.MeshStandardMaterial({
    color: 0x0f1f33,
    metalness: 0.2,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  private readonly ghostMat = new THREE.MeshStandardMaterial({
    color: 0xc99c58,
    metalness: 0.5,
    roughness: 0.45,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  private readonly blueprintEdgeMat = new THREE.LineBasicMaterial({
    color: 0x62d9f7,
    transparent: true,
    opacity: 0.62,
  });

  constructor() {
    this.maps = createSurfaceMaps();
    const mf = this.createMaterialFactory();

    // 1. Structural frame & wooden casing
    const woodenCase = buildWoodenCase(mf);
    this.registerPart('wooden-case', woodenCase, 0x8a6d48);

    const frontDoor = buildDoor('front', mf);
    this.frontDoorHinge = frontDoor.hingePivot;
    this.registerPart('front-door', frontDoor.group, 0x8a6d48);

    const backDoor = buildDoor('back', mf);
    this.backDoorHinge = backDoor.hingePivot;
    this.registerPart('back-door', backDoor.group, 0x8a6d48);

    const mainPlate = buildMainPlate(mf);
    this.registerPart('main-plate', mainPlate, 0xa88246);

    const cornerPillars = buildCornerPillars(mf);
    this.registerPart('corner-pillars', cornerPillars, 0xc79447);

    // 2. Stationary bronze arbor shafts across active axes
    const shaftMat = mf.makeSteelOrSilver();
    for (const id of ['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'L', 'M', 'N', 'O', 'P', 'Q'] as AxisId[]) {
      const zMin =
        id === 'G' || id === 'I'
          ? -3.4
          : id === 'N' || id === 'O' || id === 'Q'
            ? -3.4
            : -2.8;
      const zMax = id === 'B' ? 3.55 : id === 'E' ? 0.2 : 0.1;
      const len = zMax - zMin;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(id === 'B' ? 0.19 : 0.12, id === 'B' ? 0.19 : 0.12, len, 14),
        shaftMat
      );
      stem.rotation.x = Math.PI / 2;
      stem.position.set(AXES[id].x, AXES[id].y, (zMin + zMax) / 2);
      stem.castShadow = false;
      this.root.add(stem);
      this.shaftStems.push(stem);
    }

    // 3. Hand crank & gear train (34 spur gears + a1 crown wheel)
    const crank = buildHandCrank(mf);
    this.crankPivot = crank.spinPivot;
    this.registerPart('hand-crank', crank.root, 0xe6b450);

    // Build rotating carrier frame container centered at E for epicyclic k1/k2
    this.carrierTurntable.position.set(AXES.E.x, AXES.E.y, 0);
    this.root.add(this.carrierTurntable);

    for (const spec of GEAR_SPECS) {
      this.buildAndRegisterGear(spec, mf);
    }

    // 4. Front Dials, Rotating Egyptian Ring, Parapegma Plaques
    const frontDials = buildFrontDials(mf, this.maps);
    this.egyptianRing = frontDials.egyptianRingGroup;
    this.registerPart('zodiac-ring', frontDials.zodiacGroup, 0xd4a359);
    this.registerPart('egyptian-calendar-ring', frontDials.egyptianRingGroup, 0xe6b450);
    this.registerPart('parapegma-plates', frontDials.parapegmaGroup, 0xb88b48);

    // 5. Freeth 2021 Planetary Cosmos & Pointers
    this.cosmos = buildCosmosAndPointers(mf, this.maps);
    this.registerPart('cosmos-planets', this.cosmos.group, 0xb185db);
    this.registerPart('sun-pointer', this.cosmos.sunPointerGroup, 0xe6b450);
    this.registerPart('moon-pointer', this.cosmos.moonPointerGroup, 0x4ecdc4);
    this.registerPart('r1-phase-sphere', this.cosmos.moonSphereGroup, 0x38a3f1);
    this.registerPart('draconic-pointer', this.cosmos.draconicPointerGroup, 0xe87a4a);

    // 6. Back Spiral Dials & Subsidiary Dials
    this.backDials = buildBackDials(mf);
    this.registerPart('metonic-dial', this.backDials.metonicDialGroup, 0x52c47b);
    this.registerPart('metonic-pointer', this.backDials.metonicPointerGroup, 0x52c47b);
    this.registerPart('olympiad-dial', this.backDials.olympiadDialGroup, 0x52c47b);
    this.registerPart('callippic-dial', this.backDials.callippicDialGroup, 0x52c47b);
    this.registerPart('saros-dial', this.backDials.sarosDialGroup, 0xe87a4a);
    this.registerPart('saros-pointer', this.backDials.sarosPointerGroup, 0xe87a4a);
    this.registerPart('exeligmos-dial', this.backDials.exeligmosDialGroup, 0xe87a4a);

    // 7. Coaxial dashed explode alignment guide lines
    this.buildGuideLines();
    this.root.add(this.guideLinesGroup);
    this.guideLinesGroup.visible = false;

    this.applyVisibility();
  }

  private createMaterialFactory(): MaterialFactory {
    return {
      makeBronze: (tint = 0xc99649, roughness = 0.34, metalness = 0.9) =>
        new THREE.MeshStandardMaterial({
          color: tint,
          roughness,
          metalness,
          bumpMap: this.maps.bronzeBump,
          bumpScale: 0.015,
          roughnessMap: this.maps.bronzeRough,
        }),
      makeDarkBronze: () =>
        new THREE.MeshStandardMaterial({
          color: 0x6b4d27,
          roughness: 0.44,
          metalness: 0.85,
          bumpMap: this.maps.bronzeBump,
          bumpScale: 0.018,
        }),
      makeSteelOrSilver: () =>
        new THREE.MeshStandardMaterial({
          color: 0xaab2bd,
          roughness: 0.3,
          metalness: 0.92,
        }),
      makeWood: () =>
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: this.maps.woodColor,
          bumpMap: this.maps.woodBump,
          bumpScale: 0.04,
          roughness: 0.78,
          metalness: 0.08,
        }),
      makeDialPlate: (map: THREE.Texture) =>
        new THREE.MeshStandardMaterial({
          map,
          roughness: 0.42,
          metalness: 0.62,
          bumpMap: this.maps.bronzeBump,
          bumpScale: 0.008,
        }),
    };
  }

  private buildAndRegisterGear(spec: GearSpec, mf: MaterialFactory) {
    const group = new THREE.Group();

    // Subtle natural bronze alloy tint per train so adjacent gears read crisply
    const bronzeTints: Record<number, number> = {
      0xe6b450: 0xd9a752,
      0x4ecdc4: 0xc2934e,
      0x38a3f1: 0xd5a14a,
      0x52c47b: 0xb8863d,
      0xe87a4a: 0xcc8c4b,
    };
    const mat = mf.makeBronze(bronzeTints[spec.trainColor] ?? 0xc99649, 0.32, 0.9);

    if (spec.isCrown) {
      // Right-angle contrate wheel a1 sitting along +X meshing into rim of b1!
      const b1PitchR = (223 * 0.058) / 2; // 6.467 cm
      const crownGeo = createCrownGearGeometry(spec.teeth, spec.module, spec.thickness, spec.boreRadius);
      const mesh = new THREE.Mesh(crownGeo, mat);
      this.a1Pivot.add(mesh);
      // Local crown axle is +Z with teeth projecting toward -Z.
      // Rotating Y by +PI/2 maps local -Z -> -X so teeth engage b1's +X rim cleanly.
      group.position.set(b1PitchR + 0.22, 0, spec.z);
      group.rotation.set(0, Math.PI / 2, 0);
      group.add(this.a1Pivot);
      tagPart(group, spec.id);
      this.registerPart(spec.id, group, spec.trainColor, this.a1Pivot);
      return;
    }

    const geo = createSpurGearGeometry(spec);
    const mesh = new THREE.Mesh(geo, mat);
    const spinGroup = new THREE.Group();
    spinGroup.add(mesh);

    // Raised beveled central boss hub
    const rOuter = (spec.teeth * spec.module) / 2;
    if (rOuter > spec.boreRadius + 0.25) {
      const boss = new THREE.Mesh(
        createHubBossGeometry(spec.boreRadius, Math.min(rOuter * 0.48, spec.boreRadius + 0.26), spec.thickness + 0.09),
        mf.makeDarkBronze()
      );
      spinGroup.add(boss);
    }

    // Physical drive pin protruding from k1 straight into k2's radial slot!
    if (spec.hasDrivePin) {
      const pinMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.058, 0.44, 16),
        new THREE.MeshStandardMaterial({
          color: 0xffe49e,
          metalness: 0.95,
          roughness: 0.16,
          emissive: 0x3a2605,
        })
      );
      pinMesh.rotation.x = Math.PI / 2;
      pinMesh.position.set(EPICYCLIC.rPin, 0, -0.18);
      spinGroup.add(pinMesh);
    }

    // Carrier mounting arm pillars on e3 connecting visually toward k1/k2
    if (spec.isCarrier) {
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(EPICYCLIC.rEK + 0.7, 0.62, 0.12),
        mf.makeDarkBronze()
      );
      arm.position.set(EPICYCLIC.rEK / 2, 0, -0.12);
      spinGroup.add(arm);
    }

    group.add(spinGroup);

    if (spec.axis === 'K1_CARRIER') {
      group.position.set(EPICYCLIC.rEK, 0, spec.z);
      this.k1Pivot.add(spinGroup);
      group.add(this.k1Pivot);
      this.carrierTurntable.add(group);
      tagPart(group, spec.id);
      this.registerPart(spec.id, group, spec.trainColor, this.k1Pivot, false);
      return;
    }

    if (spec.axis === 'K2_CARRIER') {
      group.position.set(EPICYCLIC.rEK + EPICYCLIC.eOffset, 0, spec.z);
      this.k2Pivot.add(spinGroup);
      group.add(this.k2Pivot);
      this.carrierTurntable.add(group);
      tagPart(group, spec.id);
      this.registerPart(spec.id, group, spec.trainColor, this.k2Pivot, false);
      return;
    }

    const pos = getGearWorldXY(spec)!;
    group.position.set(pos.x, pos.y, spec.z);
    tagPart(group, spec.id);
    this.registerPart(spec.id, group, spec.trainColor, spinGroup);
  }

  private registerPart(
    id: string,
    root: THREE.Group,
    trainColor: number,
    spinTarget?: THREE.Object3D,
    addToSceneRoot = true
  ) {
    if (addToSceneRoot) {
      this.root.add(root);
    }
    const def = PARTS_BY_ID[id];
    const explodeOffset = def
      ? new THREE.Vector3(...def.explodeOffset)
      : new THREE.Vector3(0, 0, 0);

    const originalMaterials = new Map<THREE.Mesh, THREE.Material>();
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        originalMaterials.set(m, m.material as THREE.Material);
      }
    });

    this.parts.set(id, {
      id,
      root,
      basePosition: root.position.clone(),
      explodeOffset,
      spinTarget,
      trainColor,
      isFragment: def ? isConfirmedFragment(def.preservation) : false,
      originalMaterials,
      edgeOverlays: [],
    });
  }

  private buildGuideLines() {
    const lineMat = new THREE.LineDashedMaterial({
      color: 0xd4a359,
      dashSize: 0.45,
      gapSize: 0.35,
      transparent: true,
      opacity: 0.5,
    });
    for (const id of ['B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'L', 'M', 'N', 'O', 'P', 'Q'] as AxisId[]) {
      const p = AXES[id];
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(p.x, p.y, -15.5),
        new THREE.Vector3(p.x, p.y, id === 'B' ? 10.5 : 2.5),
      ]);
      const line = new THREE.Line(geo, lineMat);
      line.computeLineDistances();
      this.guideLinesGroup.add(line);
    }
  }

  private ensureEdgeOverlays(handle: PartHandle) {
    if (handle.edgeOverlays.length > 0) return;
    handle.originalMaterials.forEach((_mat, mesh) => {
      if (mesh.geometry && mesh.geometry.attributes.position.count < 30000) {
        const edges = new THREE.EdgesGeometry(mesh.geometry, 26);
        const seg = new THREE.LineSegments(edges, this.blueprintEdgeMat);
        seg.visible = false;
        seg.userData.isEdgeOverlay = true;
        mesh.add(seg);
        handle.edgeOverlays.push(seg);
      }
    });
  }

  setExplodeFactor(factor: number) {
    this.explodeFactor = Math.max(0, Math.min(1, factor));
    const f = this.explodeFactor;
    this.parts.forEach((h) => {
      if (this.isolatedPartId) return;
      h.root.position.copy(h.basePosition).addScaledVector(h.explodeOffset, f);
    });
    this.guideLinesGroup.visible = !this.isolatedPartId && f > 0.04;
    // Also shift carrierTurntable parent Z smoothly? Keep carrier local Z=0 and move e3, k1, k2 directly!
    // Wait: k1 and k2 are children of carrierTurntable, so keep carrierTurntable at (E.x, E.y, 0).
  }

  setVisualMode(mode: VisualMode) {
    this.currentMode = mode;
    this.refreshMaterials();
  }

  setLayerVisibility(partial: Partial<LayerVisibility>) {
    this.layerVis = { ...this.layerVis, ...partial };
    this.applyVisibility();
  }

  getLayerVisibility(): LayerVisibility {
    return { ...this.layerVis };
  }

  setHoveredPart(partId: string | null) {
    if (this.hoveredPartId === partId) return;
    this.hoveredPartId = partId;
    this.refreshMaterials();
  }

  setIsolation(partId: string | null, neighborIds: string[] = []) {
    this.isolatedPartId = partId;
    this.isolationNeighbors = new Set(neighborIds);

    if (partId) {
      // Snap all positions to clean assembled datum inside scanner so neighbors mesh accurately!
      this.parts.forEach((h) => {
        h.root.position.copy(h.basePosition);
      });
      this.guideLinesGroup.visible = false;
    } else {
      this.setExplodeFactor(this.explodeFactor);
    }

    this.applyVisibility();
    this.refreshMaterials();
  }

  private applyVisibility() {
    if (this.isolatedPartId) {
      this.parts.forEach((h) => {
        h.root.visible = h.id === this.isolatedPartId || this.isolationNeighbors.has(h.id);
      });
      for (const s of this.shaftStems) s.visible = false;
      this.guideLinesGroup.visible = false;
      return;
    }

    const v = this.layerVis;
    this.parts.forEach((h) => {
      if (h.id === 'wooden-case' || h.id === 'front-door' || h.id === 'back-door') {
        h.root.visible = v.casingDoors;
      } else if (
        h.id === 'zodiac-ring' ||
        h.id === 'egyptian-calendar-ring' ||
        h.id === 'parapegma-plates'
      ) {
        h.root.visible = v.frontPlate;
      } else if (
        h.id === 'metonic-dial' ||
        h.id === 'metonic-pointer' ||
        h.id === 'olympiad-dial' ||
        h.id === 'callippic-dial' ||
        h.id === 'saros-dial' ||
        h.id === 'saros-pointer' ||
        h.id === 'exeligmos-dial'
      ) {
        h.root.visible = v.backPlate;
      } else if (h.id === 'cosmos-planets' || h.id === 'draconic-pointer') {
        h.root.visible = v.planetaryCosmos;
      } else {
        h.root.visible = true;
      }
    });
    for (const s of this.shaftStems) s.visible = true;
  }

  private refreshMaterials() {
    const mode = this.currentMode;

    this.parts.forEach((h) => {
      const isGhostNeighbor =
        this.isolatedPartId !== null &&
        h.id !== this.isolatedPartId &&
        this.isolationNeighbors.has(h.id);
      const isHovered = this.hoveredPartId === h.id && !this.isolatedPartId;

      if (mode === 'blueprint') {
        this.ensureEdgeOverlays(h);
      }
      for (const e of h.edgeOverlays) {
        e.visible = mode === 'blueprint' && !isGhostNeighbor;
      }

      h.originalMaterials.forEach((orig, mesh) => {
        if (isGhostNeighbor) {
          mesh.material = this.ghostMat;
          return;
        }

        if (mode === 'bronze') {
          mesh.material = orig;
          if ((orig as THREE.MeshStandardMaterial).emissive) {
            const m = orig as THREE.MeshStandardMaterial;
            if (isHovered) {
              m.emissive.setHex(0x52360c);
              m.emissiveIntensity = 0.85;
            } else {
              m.emissive.setHex(0x000000);
              m.emissiveIntensity = 0;
            }
          }
          return;
        }

        if (mode === 'patina') {
          // Confirmed surviving Fragments A-D show oxidized malachite verdigris; reconstructed parts stay warm muted bronze
          const cacheKey = h.isFragment ? '__patinaFrag' : '__patinaRecon';
          let mat = mesh.userData[cacheKey] as THREE.MeshStandardMaterial | undefined;
          if (!mat) {
            mat = h.isFragment
              ? new THREE.MeshStandardMaterial({
                  color: 0xffffff,
                  map: this.maps.patinaColor,
                  bumpMap: this.maps.patinaBump,
                  bumpScale: 0.035,
                  roughness: 0.72,
                  metalness: 0.42,
                })
              : new THREE.MeshStandardMaterial({
                  color: 0x9c8256,
                  roughness: 0.58,
                  metalness: 0.62,
                  bumpMap: this.maps.bronzeBump,
                  bumpScale: 0.015,
                });
            // Keep legible engraved textures slightly tinted on dial plates
            if ((orig as THREE.MeshStandardMaterial).map && (orig as THREE.MeshStandardMaterial).map !== this.maps.woodColor) {
              mat.map = (orig as THREE.MeshStandardMaterial).map;
              mat.color.setHex(h.isFragment ? 0xa6c7b4 : 0xdcc49a);
            }
            mesh.userData[cacheKey] = mat;
          }
          mesh.material = mat;
          mat.emissive.setHex(isHovered ? 0x224a3a : 0x000000);
          return;
        }

        if (mode === 'xray') {
          const isShell =
            h.id === 'wooden-case' ||
            h.id === 'front-door' ||
            h.id === 'back-door' ||
            h.id === 'main-plate' ||
            h.id === 'zodiac-ring' ||
            h.id === 'egyptian-calendar-ring' ||
            h.id === 'parapegma-plates' ||
            h.id === 'metonic-dial' ||
            h.id === 'saros-dial';

          let mat = mesh.userData.__xrayMat as THREE.MeshStandardMaterial | undefined;
          if (!mat) {
            mat = isShell
              ? new THREE.MeshStandardMaterial({
                  color: 0x7694b8,
                  transparent: true,
                  opacity: 0.14,
                  depthWrite: false,
                  roughness: 0.18,
                  metalness: 0.3,
                  side: THREE.DoubleSide,
                })
              : new THREE.MeshStandardMaterial({
                  color: h.trainColor,
                  emissive: h.trainColor,
                  emissiveIntensity: 0.28,
                  roughness: 0.26,
                  metalness: 0.78,
                });
            mesh.userData.__xrayMat = mat;
          }
          mesh.material = mat;
          if (!isShell) {
            mat.emissiveIntensity = isHovered ? 0.75 : 0.28;
          }
          return;
        }

        if (mode === 'blueprint') {
          mesh.material = this.blueprintMat;
        }
      });
    });
  }

  /**
   * Synchronizes every 3D gear, epicyclic pin/slot, sliding spiral pointer, planetary arm,
   * Moon phase sphere, and calendar ring with the exact kinematic solver output.
   */
  updateKinematics(state: MechanismState, calendarOffsetDays: number, dt: number) {
    // 1. Update carrier turntable rotation around shaft E (drives k1 & k2 orbit!)
    this.carrierTurntable.rotation.z = state.gearAngles.e3 ?? 0;

    // 2. Spin every individual gear around its local axis
    for (const spec of GEAR_SPECS) {
      const h = this.parts.get(spec.id);
      if (!h?.spinTarget) continue;
      if (spec.id === 'a1') {
        h.spinTarget.rotation.z = -(state.gearAngles.a1 ?? 0);
      } else if (spec.id === 'k1') {
        h.spinTarget.rotation.z = state.k1LocalAngle;
      } else if (spec.id === 'k2') {
        h.spinTarget.rotation.z = state.k2LocalAngle;
      } else {
        h.spinTarget.rotation.z = state.gearAngles[spec.id] ?? 0;
      }
    }

    // 3. Hand crank matches input shaft a1
    this.crankPivot.rotation.x = state.crankAngleX;

    // 4. Front dial pointers (0° Aries = +Y -> offset +PI/2 because pointer geometry starts along +X!)
    this.cosmos.sunPointerGroup.rotation.z = Math.PI / 2 - state.sunLongitudeRad;
    this.cosmos.moonPointerGroup.rotation.z = Math.PI / 2 - state.moonLongitudeRad;
    this.cosmos.moonSphereGroup.rotation.z = Math.PI / 2 - state.moonLongitudeRad;
    // Rotate half-silvered Moon sphere around its radial X axis strictly by lunar elongation ψ!
    this.cosmos.moonSphereMesh.rotation.x = state.moonElongationRad;
    this.cosmos.moonDiffGear.rotation.z = state.moonElongationRad;
    this.cosmos.draconicPointerGroup.rotation.z = Math.PI / 2 + state.nodeLongitudeRad;

    // 5. Front Cosmos planets (Freeth 2021) + gentle spinning internal gear nest
    for (const pNode of this.cosmos.planets) {
      const ps = state.planets.find((p) => p.id === pNode.id);
      if (!ps) continue;
      pNode.ringPivot.rotation.z = Math.PI / 2 + ps.frontAngleZ;
      pNode.armPivot.rotation.z = 0;
    }
    this.cosmos.frontGears.forEach((fg, idx) => {
      fg.rotation.z = -state.sunLongitudeRad * [1, 1.62, 0.53, 0.084][idx];
    });

    // 6. Movable Egyptian Calendar Ring (manual leap-day calibration!)
    this.egyptianRing.rotation.z = -(calendarOffsetDays / 365) * Math.PI * 2;

    // 7. Back spiral pointers + telescopic sliding follower carriages riding strictly inside grooves!
    const metAngle = SPIRAL_SPECS.metonic.startAngle + state.metonicU * SPIRAL_SPECS.metonic.turns * Math.PI * 2;
    this.backDials.metonicPointerGroup.rotation.z = metAngle;
    this.backDials.metonicFollower.position.x = state.metonicPointerRadius;

    const sarAngle = SPIRAL_SPECS.saros.startAngle + state.sarosU * SPIRAL_SPECS.saros.turns * Math.PI * 2;
    this.backDials.sarosPointerGroup.rotation.z = sarAngle;
    this.backDials.sarosFollower.position.x = state.sarosPointerRadius;

    // Subsidiary back dials (Olympiad CCW, Callippic CW, Exeligmos CW when viewed from Back)
    this.backDials.olympiadPointer.rotation.z = Math.PI / 2 + (state.gearDeltaAngles.o1 ?? 0);
    this.backDials.callippicPointer.rotation.z = Math.PI / 2 + (state.gearDeltaAngles.q1 ?? 0);
    this.backDials.exeligmosPointer.rotation.z = Math.PI / 2 + (state.gearDeltaAngles.i1 ?? 0);

    // 8. Smoothly swing hinged casing doors open/closed
    const targetDoor = this.layerVis.doorsOpen ? -1.95 : 0;
    this.lastDoorAngle += (targetDoor - this.lastDoorAngle) * Math.min(1, dt * 6);
    this.frontDoorHinge.rotation.y = this.lastDoorAngle;
    this.backDoorHinge.rotation.y = -this.lastDoorAngle;
  }

  getPartWorldBounds(partId: string): THREE.Box3 | null {
    const h = this.parts.get(partId);
    if (!h) return null;
    h.root.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(h.root);
    return box.isEmpty() ? null : box;
  }

  getPartMeshes(): THREE.Object3D[] {
    const out: THREE.Object3D[] = [];
    this.parts.forEach((h) => {
      if (h.root.visible) out.push(h.root);
    });
    return out;
  }
}
