/**
 * Core 3D Studio Engine: WebGLRenderer, procedural RoomEnvironment lighting,
 * dark museum radial studio stage, 360-degree OrbitControls, and smooth camera fly-to presets.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type CameraPresetId = 'hero' | 'front' | 'back' | 'side-crank' | 'epicyclic' | 'top';

export interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  hero: { position: [24, 14, 34], target: [0.6, 0.2, -0.2] },
  front: { position: [0, 0, 42], target: [0, 0, 2.5] },
  back: { position: [0, 0, -42], target: [0, 0, -3.0] },
  'side-crank': { position: [26, 4.5, 11], target: [6.8, 0, 1.45] },
  epicyclic: { position: [4.2, -5.8, -11.5], target: [1.2, -1.8, -1.85] },
  top: { position: [2, 40, 12], target: [0, 0, -0.5] },
};

interface FlyTween {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  elapsed: number;
  duration: number;
}

export class SceneManager {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  private readonly container: HTMLElement;
  private flyTween: FlyTween | null = null;
  private readonly stageGroup: THREE.Group;

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090c12);
    this.scene.fog = new THREE.FogExp2(0x090c12, 0.0075);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);

    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 280);
    this.camera.position.set(...CAMERA_PRESETS.hero.position);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Procedural HDR environment (zero external files)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.72;
    pmrem.dispose();

    // 3-point museum studio lighting
    const hemi = new THREE.HemisphereLight(0xd9e6ff, 0x3b2c1a, 0.55);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1dc, 2.35);
    key.position.set(22, 26, 28);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 4;
    key.shadow.camera.far = 90;
    const d = 22;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    // Warm rear fill so the Metonic & Saros back dials shine brightly from -Z!
    const backKey = new THREE.DirectionalLight(0xffe9c8, 1.9);
    backKey.position.set(-18, 14, -30);
    this.scene.add(backKey);

    // Cool museum rim light for sharp bronze silhouette separation
    const rim = new THREE.DirectionalLight(0x9ec8f5, 0.9);
    rim.position.set(-24, -10, 14);
    this.scene.add(rim);

    // Grounded museum measurement turntable base below the machine
    this.stageGroup = this.buildStudioPedestal();
    this.scene.add(this.stageGroup);

    // Full 360-degree zoom in/out OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.minDistance = 2.2;
    this.controls.maxDistance = 95;
    this.controls.minPolarAngle = 0.02;
    this.controls.maxPolarAngle = Math.PI - 0.02;
    this.controls.target.set(...CAMERA_PRESETS.hero.target);
    this.controls.update();

    // Cancel camera tween immediately on user drag/zoom
    this.controls.addEventListener('start', () => {
      this.flyTween = null;
    });

    window.addEventListener('resize', this.handleResize);
  }

  private buildStudioPedestal(): THREE.Group {
    const g = new THREE.Group();
    const yFloor = -19.2;

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd4a359,
      transparent: true,
      opacity: 0.16,
    });
    for (const r of [14, 21, 29]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.08, 96), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = yFloor;
      g.add(ring);
    }

    // Subtle radial azimuth ticks around outer studio circle
    const tickPos: number[] = [];
    for (let deg = 0; deg < 360; deg += 15) {
      const a = (deg * Math.PI) / 180;
      const r0 = deg % 45 === 0 ? 27.6 : 28.4;
      tickPos.push(Math.cos(a) * r0, yFloor, Math.sin(a) * r0);
      tickPos.push(Math.cos(a) * 29.0, yFloor, Math.sin(a) * 29.0);
    }
    const tickGeo = new THREE.BufferGeometry();
    tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickPos, 3));
    g.add(
      new THREE.LineSegments(
        tickGeo,
        new THREE.LineBasicMaterial({ color: 0xd4a359, transparent: true, opacity: 0.22 })
      )
    );

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(65, 64),
      new THREE.MeshStandardMaterial({
        color: 0x0b0f17,
        metalness: 0.35,
        roughness: 0.85,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = yFloor - 0.06;
    floor.receiveShadow = true;
    g.add(floor);

    return g;
  }

  flyTo(
    position: THREE.Vector3 | [number, number, number],
    target: THREE.Vector3 | [number, number, number],
    duration = 0.72
  ) {
    this.flyTween = {
      startPos: this.camera.position.clone(),
      endPos: Array.isArray(position) ? new THREE.Vector3(...position) : position.clone(),
      startTarget: this.controls.target.clone(),
      endTarget: Array.isArray(target) ? new THREE.Vector3(...target) : target.clone(),
      elapsed: 0,
      duration,
    };
  }

  applyPreset(id: CameraPresetId, duration = 0.72) {
    const p = CAMERA_PRESETS[id];
    this.flyTo(p.position, p.target, duration);
  }

  setStageVisible(visible: boolean) {
    this.stageGroup.visible = visible;
  }

  update(dt: number) {
    if (this.flyTween) {
      this.flyTween.elapsed += dt;
      const u = Math.min(1, this.flyTween.elapsed / this.flyTween.duration);
      const ease = 1 - Math.pow(1 - u, 3);
      this.camera.position.lerpVectors(this.flyTween.startPos, this.flyTween.endPos, ease);
      this.controls.target.lerpVectors(this.flyTween.startTarget, this.flyTween.endTarget, ease);
      if (u >= 1) this.flyTween = null;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  handleResize = () => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  dispose() {
    window.removeEventListener('resize', this.handleResize);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
