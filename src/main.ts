/**
 * Entry point for the Antikythera Mechanism 3D Scientific Atlas.
 * Wires SceneManager, MachineAssembly, PartScanner, Kinematics, Telemetry, and UI.
 */

import './styles.css';
import { computeTelemetry } from './simulation/astronomy';
import { computeMechanismState } from './simulation/kinematics';
import { MachineAssembly } from './studio/machineAssembly';
import { PartScanner } from './studio/partScanner';
import { SceneManager } from './studio/sceneManager';
import { UIController } from './ui/uiController';

function boot() {
  const viewport = document.getElementById('viewport');
  if (!viewport) {
    throw new Error('Viewport container missing');
  }

  const sceneManager = new SceneManager(viewport);
  const assembly = new MachineAssembly();
  sceneManager.scene.add(assembly.root);

  const scanner = new PartScanner(sceneManager, assembly);

  let solarYears = 0.0; // Start at calibrated Saros Origin Epoch (12 May 205 BC)
  let calendarOffsetDays = 0;
  let playing = true;
  let direction: 1 | -1 = 1;
  let speedYrsPerSec = 0.0808496; // 1 synodic month / sec
  let explodeCurrent = 0;
  let explodeTarget = 0;

  const ui = new UIController(sceneManager, assembly, scanner, {
    setPlaying: (p) => {
      playing = p;
    },
    setDirection: (d) => {
      direction = d;
    },
    setSpeed: (s) => {
      speedYrsPerSec = s;
    },
    setSolarYears: (y) => {
      solarYears = y;
    },
    nudgeSolarYears: (dy) => {
      solarYears += dy;
    },
    shiftCalendarRing: (days) => {
      calendarOffsetDays += days;
    },
    setExplodeTarget: (f) => {
      explodeTarget = Math.max(0, Math.min(1, f));
    },
    isPlaying: () => playing,
  });

  // Expose minimal read-only debug handle for automated inspection
  (window as unknown as Record<string, unknown>).__ANTIKYTHERA__ = {
    getPartCount: () => assembly.parts.size,
    getState: () => ({ solarYears, playing, explodeCurrent }),
    setMode: (m: 'assembly' | 'exploded' | 'scanner' | 'kinematics') => ui.setMode(m),
    openPart: (id: string) => ui.openScannerForPart(id),
    setCameraPreset: (p: 'hero' | 'front' | 'back' | 'side-crank' | 'epicyclic' | 'top') =>
      sceneManager.applyPreset(p, 0.01),
    setExplode: (f: number) => {
      explodeTarget = f;
      explodeCurrent = f;
      assembly.setExplodeFactor(f);
    },
  };

  let lastTime = performance.now();
  let lastUiUpdate = 0;

  function animate(now: number) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (playing) {
      solarYears += direction * speedYrsPerSec * dt;
    }

    // Smoothly interpolate explode factor
    if (Math.abs(explodeTarget - explodeCurrent) > 0.001) {
      explodeCurrent += (explodeTarget - explodeCurrent) * Math.min(1, dt * 8);
      assembly.setExplodeFactor(explodeCurrent);
    }

    const state = computeMechanismState(solarYears);
    assembly.updateKinematics(state, calendarOffsetDays, dt);
    scanner.update(dt);
    sceneManager.update(dt);

    // Throttle DOM telemetry refresh slightly to keep 60fps silky
    if (now - lastUiUpdate > 66) {
      const tel = computeTelemetry(state, calendarOffsetDays);
      ui.updateFrame(state, tel);
      lastUiUpdate = now;
    }
  }

  // Initial synchronous frame render
  const initState = computeMechanismState(solarYears);
  assembly.updateKinematics(initState, calendarOffsetDays, 1);
  ui.updateFrame(initState, computeTelemetry(initState, calendarOffsetDays));
  requestAnimationFrame(animate);
}

boot();
