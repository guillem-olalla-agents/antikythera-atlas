/**
 * Interactive 3D Part Isolation & Micro-CT Optical Scanner.
 * - Raycast hover & click selection (distinguishing orbit drags from clicks)
 * - Part isolation with optional translucent meshing neighbor ghosting
 * - Animated cyan Micro-CT sweeping scan plane + 3D caliper bounding box brackets
 * - Smooth camera framing around isolated component bounding sphere
 */

import * as THREE from 'three';
import { PARTS_BY_ID, PARTS_CATALOG } from '../data/partsCatalog';
import type { MachineAssembly } from './machineAssembly';
import type { SceneManager } from './sceneManager';

export interface ScannerOptions {
  scanSweep: boolean;
  calipers: boolean;
  showNeighbors: boolean;
}

export class PartScanner {
  private readonly sceneManager: SceneManager;
  private readonly assembly: MachineAssembly;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };

  private activePartId: string | null = null;
  private options: ScannerOptions = {
    scanSweep: true,
    calipers: true,
    showNeighbors: true,
  };

  private savedCameraPos: THREE.Vector3 | null = null;
  private savedTarget: THREE.Vector3 | null = null;

  private readonly overlayGroup = new THREE.Group();
  private readonly scanPlaneGroup = new THREE.Group();
  private readonly caliperGroup = new THREE.Group();
  private partBounds = new THREE.Box3();
  private scanPhase = 0;

  onHover?: (partId: string | null, clientX: number, clientY: number) => void;
  onSelectPart?: (partId: string) => void;

  constructor(sceneManager: SceneManager, assembly: MachineAssembly) {
    this.sceneManager = sceneManager;
    this.assembly = assembly;

    this.overlayGroup.visible = false;
    this.overlayGroup.add(this.scanPlaneGroup, this.caliperGroup);
    sceneManager.scene.add(this.overlayGroup);

    const dom = sceneManager.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerup', this.handlePointerUp);
  }

  private getHitPartId(clientX: number, clientY: number): string | null {
    const rect = this.sceneManager.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.sceneManager.camera);

    const hits = this.raycaster.intersectObjects(this.assembly.getPartMeshes(), true);
    for (const hit of hits) {
      if (hit.object.userData.isEdgeOverlay) continue;
      if (!hit.object.visible) continue;
      const pid = hit.object.userData.partId as string | undefined;
      if (pid && PARTS_BY_ID[pid]) {
        return pid;
      }
    }
    return null;
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.activePartId) {
      this.onHover?.(null, e.clientX, e.clientY);
      return;
    }
    const pid = this.getHitPartId(e.clientX, e.clientY);
    this.assembly.setHoveredPart(pid);
    this.sceneManager.renderer.domElement.style.cursor = pid ? 'pointer' : 'grab';
    this.onHover?.(pid, e.clientX, e.clientY);
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 5) return; // Ignore orbit drag releases
    const pid = this.getHitPartId(e.clientX, e.clientY);
    if (pid) {
      this.onSelectPart?.(pid);
    }
  };

  private rebuildOverlay(box: THREE.Box3) {
    this.scanPlaneGroup.clear();
    this.caliperGroup.clear();

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const pad = Math.max(0.35, Math.max(size.x, size.y, size.z) * 0.14);
    const sx = size.x + pad * 2;
    const sy = size.y + pad * 2;
    const sz = size.z + pad * 2;

    // 1. Sleek optical Micro-CT laser sweep plane
    const planeGeo = new THREE.PlaneGeometry(sx, sy);
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0x4ecdc4,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const plane = new THREE.Mesh(planeGeo, planeMat);
    const borderGeo = new THREE.EdgesGeometry(planeGeo);
    const border = new THREE.LineSegments(
      borderGeo,
      new THREE.LineBasicMaterial({ color: 0x7ff5ea, transparent: true, opacity: 0.9 })
    );
    plane.add(border);
    this.scanPlaneGroup.add(plane);
    this.scanPlaneGroup.position.copy(center);

    // 2. 3D engineering caliper bounding wireframe brackets
    const minX = center.x - sx / 2;
    const maxX = center.x + sx / 2;
    const minY = center.y - sy / 2;
    const maxY = center.y + sy / 2;
    const minZ = center.z - sz / 2;
    const maxZ = center.z + sz / 2;
    const arm = Math.min(sx, sy, sz) * 0.25 + 0.15;

    const pts: number[] = [];
    const corners: Array<[number, number, number, number, number, number]> = [
      [minX, minY, minZ, 1, 1, 1],
      [maxX, minY, minZ, -1, 1, 1],
      [minX, maxY, minZ, 1, -1, 1],
      [maxX, maxY, minZ, -1, -1, 1],
      [minX, minY, maxZ, 1, 1, -1],
      [maxX, minY, maxZ, -1, 1, -1],
      [minX, maxY, maxZ, 1, -1, -1],
      [maxX, maxY, maxZ, -1, -1, -1],
    ];
    for (const [x, y, z, dx, dy, dz] of corners) {
      pts.push(x, y, z, x + dx * arm, y, z);
      pts.push(x, y, z, x, y + dy * arm, z);
      pts.push(x, y, z, x, y, z + dz * arm);
    }
    const calGeo = new THREE.BufferGeometry();
    calGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const calLines = new THREE.LineSegments(
      calGeo,
      new THREE.LineBasicMaterial({ color: 0xd4a359, transparent: true, opacity: 0.78 })
    );
    this.caliperGroup.add(calLines);

    // Axis crosshair ring centered on component
    const crossGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(center.x - sx * 0.6, center.y, center.z),
      new THREE.Vector3(center.x + sx * 0.6, center.y, center.z),
      new THREE.Vector3(center.x, center.y - sy * 0.6, center.z),
      new THREE.Vector3(center.x, center.y + sy * 0.6, center.z),
    ]);
    this.caliperGroup.add(
      new THREE.LineSegments(
        crossGeo,
        new THREE.LineBasicMaterial({ color: 0x4ecdc4, transparent: true, opacity: 0.35 })
      )
    );

    this.scanPlaneGroup.visible = this.options.scanSweep;
    this.caliperGroup.visible = this.options.calipers;
  }

  enterScan(partId: string) {
    const def = PARTS_BY_ID[partId];
    if (!def) return;

    if (!this.activePartId) {
      this.savedCameraPos = this.sceneManager.camera.position.clone();
      this.savedTarget = this.sceneManager.controls.target.clone();
    }
    this.activePartId = partId;
    this.sceneManager.setStageVisible(false);

    const neighbors = this.options.showNeighbors
      ? [...def.meshingInputs, ...def.meshingOutputs]
      : [];
    this.assembly.setIsolation(partId, neighbors);

    const box = this.assembly.getPartWorldBounds(partId);
    if (box) {
      this.partBounds.copy(box);
      this.rebuildOverlay(box);
      this.overlayGroup.visible = true;

      const sphere = new THREE.Sphere();
      box.getBoundingSphere(sphere);
      const dist = Math.max(3.6, sphere.radius * 2.85);
      // Inspect back-facing dials cleanly from -Z; gears & front dials from +Z
      const zSign = def.subsystem === 'back-dials' || def.id === 'e3' || def.id === 'k1' || def.id === 'k2' ? -1 : 1;
      const camPos = sphere.center.clone().add(new THREE.Vector3(dist * 0.42, dist * 0.25, zSign * dist * 0.88));
      this.sceneManager.flyTo(camPos, sphere.center, 0.68);
    }
  }

  exitScan() {
    if (!this.activePartId) return;
    this.activePartId = null;
    this.assembly.setIsolation(null);
    this.overlayGroup.visible = false;
    this.sceneManager.setStageVisible(true);

    if (this.savedCameraPos && this.savedTarget) {
      this.sceneManager.flyTo(this.savedCameraPos, this.savedTarget, 0.68);
    }
    this.savedCameraPos = null;
    this.savedTarget = null;
  }

  setOptions(partial: Partial<ScannerOptions>) {
    this.options = { ...this.options, ...partial };
    this.scanPlaneGroup.visible = this.options.scanSweep;
    this.caliperGroup.visible = this.options.calipers;
    if (this.activePartId) {
      const def = PARTS_BY_ID[this.activePartId];
      if (def) {
        const neighbors = this.options.showNeighbors
          ? [...def.meshingInputs, ...def.meshingOutputs]
          : [];
        this.assembly.setIsolation(this.activePartId, neighbors);
      }
    }
  }

  getOptions(): ScannerOptions {
    return { ...this.options };
  }

  getActivePartId(): string | null {
    return this.activePartId;
  }

  stepPart(delta: 1 | -1): string {
    const idx = this.activePartId
      ? PARTS_CATALOG.findIndex((p) => p.id === this.activePartId)
      : 0;
    const nextIdx = (idx + delta + PARTS_CATALOG.length) % PARTS_CATALOG.length;
    const nextId = PARTS_CATALOG[nextIdx].id;
    this.enterScan(nextId);
    return nextId;
  }

  update(dt: number) {
    if (!this.activePartId || !this.options.scanSweep) return;
    this.scanPhase += dt * 1.45;
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    this.partBounds.getCenter(center);
    this.partBounds.getSize(size);
    const sweepRange = Math.max(0.6, size.z * 0.65 + 0.35);
    this.scanPlaneGroup.position.set(
      center.x,
      center.y,
      center.z + Math.sin(this.scanPhase) * sweepRange
    );
  }

  dispose() {
    const dom = this.sceneManager.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerup', this.handlePointerUp);
  }
}
