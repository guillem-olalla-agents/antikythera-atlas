/**
 * Clean interactive UI controller wiring the 3D Atlas Studio, Exploded Strata,
 * Part Isolation Scanner, SVG interactive Hand Crank, Material modes,
 * Live Telemetry, and Kinematic Lab together.
 */

import { HISTORICAL_EPOCHS } from '../data/historicalEpochs';
import {
  PARTS_BY_ID,
  PARTS_CATALOG,
  SUBSYSTEM_LABELS,
  isConfirmedFragment,
  type SubsystemId,
} from '../data/partsCatalog';
import type { AstronomicalTelemetry } from '../simulation/astronomy';
import type { MechanismState } from '../simulation/kinematics';
import type { MachineAssembly, VisualMode } from '../studio/machineAssembly';
import type { PartScanner } from '../studio/partScanner';
import type { CameraPresetId, SceneManager } from '../studio/sceneManager';
import { KinematicCharts } from './anomalyChart';

export type WorkspaceMode = 'assembly' | 'exploded' | 'scanner' | 'kinematics';

export interface SimControlCallbacks {
  setPlaying: (playing: boolean) => void;
  setDirection: (dir: 1 | -1) => void;
  setSpeed: (yrsPerSec: number) => void;
  setSolarYears: (yrs: number) => void;
  nudgeSolarYears: (deltaYrs: number) => void;
  shiftCalendarRing: (deltaDays: number) => void;
  setExplodeTarget: (f: number) => void;
  isPlaying: () => boolean;
}

export class UIController {
  private readonly sceneManager: SceneManager;
  private readonly assembly: MachineAssembly;
  private readonly scanner: PartScanner;
  private readonly sim: SimControlCallbacks;
  private readonly charts: KinematicCharts;

  private activeSubsystem: SubsystemId | 'all' = 'all';
  private searchQuery = '';
  private currentMode: WorkspaceMode = 'assembly';
  private selectedPartId: string = 'd2';
  private crankVisualAngle = 0;

  // Cached DOM refs
  private readonly partsListEl = document.getElementById('parts-list')!;
  private readonly partCountEl = document.getElementById('part-count')!;
  private readonly hoverTagEl = document.getElementById('hover-tag')!;
  private readonly telemetryView = document.getElementById('telemetry-view')!;
  private readonly scannerView = document.getElementById('scanner-view')!;
  private readonly kinematicLab = document.getElementById('kinematic-lab')!;
  private readonly patinaLegend = document.getElementById('patina-legend')!;
  private readonly explodeRng = document.getElementById('rng-explode') as HTMLInputElement;
  private readonly explodeVal = document.getElementById('explode-val')!;
  private readonly playBtn = document.getElementById('btn-play')!;
  private readonly crankArmG = document.getElementById('crank-arm-g')!;

  constructor(
    sceneManager: SceneManager,
    assembly: MachineAssembly,
    scanner: PartScanner,
    sim: SimControlCallbacks
  ) {
    this.sceneManager = sceneManager;
    this.assembly = assembly;
    this.scanner = scanner;
    this.sim = sim;
    this.charts = new KinematicCharts();

    this.populateEpochs();
    this.renderPartsList();
    this.bindEvents();
  }

  private populateEpochs() {
    const sel = document.getElementById('sel-epoch') as HTMLSelectElement;
    for (const ep of HISTORICAL_EPOCHS) {
      const opt = document.createElement('option');
      opt.value = ep.id;
      opt.textContent = `${ep.label} (${ep.dateLabel})`;
      sel.appendChild(opt);
    }
  }

  private bindEvents() {
    // Workspace Mode tabs
    document.querySelectorAll<HTMLButtonElement>('.mode-switch button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode as WorkspaceMode;
        this.setMode(mode);
      });
    });

    document.getElementById('btn-close-lab')!.addEventListener('click', () => {
      this.setMode('assembly');
    });

    // Visual material mode pills
    document.querySelectorAll<HTMLButtonElement>('.material-pills button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.visual as VisualMode;
        document.querySelectorAll('.material-pills button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.assembly.setVisualMode(mode);
        this.patinaLegend.classList.toggle('hidden', mode !== 'patina');
      });
    });

    // Zen panel toggle
    document.getElementById('btn-zen')!.addEventListener('click', () => {
      document.body.classList.toggle('zen');
    });

    // Layer visibility toggles
    const bindVis = (id: string, key: keyof ReturnType<MachineAssembly['getLayerVisibility']>) => {
      const el = document.getElementById(id) as HTMLInputElement;
      el.addEventListener('change', () => {
        this.assembly.setLayerVisibility({ [key]: el.checked });
      });
    };
    bindVis('vis-casing', 'casingDoors');
    bindVis('vis-doors-open', 'doorsOpen');
    bindVis('vis-front-plate', 'frontPlate');
    bindVis('vis-back-plate', 'backPlate');
    bindVis('vis-cosmos', 'planetaryCosmos');

    // Search & Subsystem filters
    const searchEl = document.getElementById('part-search') as HTMLInputElement;
    searchEl.addEventListener('input', () => {
      this.searchQuery = searchEl.value.trim().toLowerCase();
      this.renderPartsList();
    });

    document.querySelectorAll<HTMLButtonElement>('#subsystem-chips button').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeSubsystem = btn.dataset.sub as SubsystemId | 'all';
        document.querySelectorAll('#subsystem-chips button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.renderPartsList();
      });
    });

    // Camera presets
    document.querySelectorAll<HTMLButtonElement>('.camera-grid button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cam = btn.dataset.cam as CameraPresetId;
        if (cam === 'epicyclic') {
          this.assembly.setLayerVisibility({ backPlate: false });
          (document.getElementById('vis-back-plate') as HTMLInputElement).checked = false;
        }
        this.sceneManager.applyPreset(cam);
      });
    });

    // Leap-day Egyptian ring nudge
    document.getElementById('btn-ring-minus')!.addEventListener('click', () => this.sim.shiftCalendarRing(-1));
    document.getElementById('btn-ring-plus')!.addEventListener('click', () => this.sim.shiftCalendarRing(1));

    // Scanner Controls
    document.getElementById('scan-prev')!.addEventListener('click', () => {
      const pid = this.scanner.stepPart(-1);
      this.selectedPartId = pid;
      this.renderDossier(pid);
      this.renderPartsList();
    });
    document.getElementById('scan-next')!.addEventListener('click', () => {
      const pid = this.scanner.stepPart(1);
      this.selectedPartId = pid;
      this.renderDossier(pid);
      this.renderPartsList();
    });
    document.getElementById('scan-exit')!.addEventListener('click', () => {
      this.setMode('assembly');
    });

    const optSweep = document.getElementById('opt-sweep') as HTMLInputElement;
    const optCal = document.getElementById('opt-calipers') as HTMLInputElement;
    const optNbr = document.getElementById('opt-neighbors') as HTMLInputElement;
    optSweep.addEventListener('change', () => this.scanner.setOptions({ scanSweep: optSweep.checked }));
    optCal.addEventListener('change', () => this.scanner.setOptions({ calipers: optCal.checked }));
    optNbr.addEventListener('change', () => this.scanner.setOptions({ showNeighbors: optNbr.checked }));

    // Raycast Hover & Click from PartScanner
    this.scanner.onHover = (partId, x, y) => {
      if (!partId) {
        this.hoverTagEl.classList.add('hidden');
        return;
      }
      const def = PARTS_BY_ID[partId];
      if (!def) return;
      const teeth = def.teeth ? ` · ${def.teeth}T` : '';
      this.hoverTagEl.innerHTML = `<span class="code">${def.code}</span>${def.name}${teeth}`;
      this.hoverTagEl.style.left = `${x + 14}px`;
      this.hoverTagEl.style.top = `${y - 10}px`;
      this.hoverTagEl.classList.remove('hidden');
    };

    this.scanner.onSelectPart = (partId) => {
      this.openScannerForPart(partId);
    };

    // Playback transport
    this.playBtn.addEventListener('click', () => {
      const next = !this.sim.isPlaying();
      this.sim.setPlaying(next);
      this.playBtn.textContent = next ? '⏸' : '▶';
    });
    document.getElementById('btn-rev')!.addEventListener('click', () => {
      this.sim.setDirection(-1);
      this.sim.setPlaying(true);
      this.playBtn.textContent = '⏸';
    });
    document.getElementById('btn-fwd')!.addEventListener('click', () => {
      this.sim.setDirection(1);
      this.sim.setPlaying(true);
      this.playBtn.textContent = '⏸';
    });
    const speedSel = document.getElementById('sel-speed') as HTMLSelectElement;
    speedSel.addEventListener('change', () => {
      this.sim.setSpeed(parseFloat(speedSel.value));
    });

    // Historical Epoch Jump
    const epochSel = document.getElementById('sel-epoch') as HTMLSelectElement;
    epochSel.addEventListener('change', () => {
      const ep = HISTORICAL_EPOCHS.find((e) => e.id === epochSel.value);
      if (!ep) return;
      this.sim.setSolarYears(ep.solarYears);
      if (ep.recommendedCamera === 'epicyclic') {
        this.assembly.setLayerVisibility({ backPlate: false });
        (document.getElementById('vis-back-plate') as HTMLInputElement).checked = false;
      } else if (ep.recommendedCamera === 'back') {
        this.assembly.setLayerVisibility({ backPlate: true });
        (document.getElementById('vis-back-plate') as HTMLInputElement).checked = true;
      }
      if (ep.recommendedCamera && this.currentMode !== 'scanner') {
        this.sceneManager.applyPreset(ep.recommendedCamera);
      }
    });

    // Explode Slider
    this.explodeRng.addEventListener('input', () => {
      const pct = parseInt(this.explodeRng.value, 10);
      this.explodeVal.textContent = `${pct}%`;
      this.sim.setExplodeTarget(pct / 100);
    });

    // Interactive Circular SVG Hand Crank
    this.bindCrankDrag();

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space') {
        e.preventDefault();
        const next = !this.sim.isPlaying();
        this.sim.setPlaying(next);
        this.playBtn.textContent = next ? '⏸' : '▶';
      } else if (e.key === 'r' || e.key === 'R') {
        this.sceneManager.applyPreset('hero');
      } else if (e.key === 'e' || e.key === 'E') {
        this.setMode(this.currentMode === 'exploded' ? 'assembly' : 'exploded');
      } else if (e.key === 'Escape') {
        if (this.currentMode === 'scanner' || this.currentMode === 'kinematics') {
          this.setMode('assembly');
        }
      } else if (this.currentMode === 'scanner' && e.key === 'ArrowLeft') {
        const pid = this.scanner.stepPart(-1);
        this.selectedPartId = pid;
        this.renderDossier(pid);
        this.renderPartsList();
      } else if (this.currentMode === 'scanner' && e.key === 'ArrowRight') {
        const pid = this.scanner.stepPart(1);
        this.selectedPartId = pid;
        this.renderDossier(pid);
        this.renderPartsList();
      }
    });
  }

  private bindCrankDrag() {
    const svg = document.getElementById('crank-svg')!;
    let dragging = false;
    let lastAngle = 0;

    const getAngle = (e: PointerEvent) => {
      const r = svg.getBoundingClientRect();
      return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
    };

    svg.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastAngle = getAngle(e);
      svg.setPointerCapture(e.pointerId);
      this.sim.setPlaying(false);
      this.playBtn.textContent = '▶';
    });

    svg.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const a = getAngle(e);
      let da = a - lastAngle;
      if (da > Math.PI) da -= Math.PI * 2;
      if (da < -Math.PI) da += Math.PI * 2;
      lastAngle = a;
      // Authentic crank ratio: 48/223 tropical years per crank revolution!
      const deltaYrs = (da / (Math.PI * 2)) * (48 / 223);
      this.sim.nudgeSolarYears(deltaYrs);
    });

    const endDrag = () => {
      dragging = false;
    };
    svg.addEventListener('pointerup', endDrag);
    svg.addEventListener('pointercancel', endDrag);
  }

  setMode(mode: WorkspaceMode) {
    this.currentMode = mode;
    document.querySelectorAll<HTMLButtonElement>('.mode-switch button').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === mode);
    });

    if (mode === 'scanner') {
      this.telemetryView.classList.add('hidden');
      this.scannerView.classList.remove('hidden');
      this.kinematicLab.classList.add('hidden');
      this.openScannerForPart(this.selectedPartId);
      return;
    }

    this.scanner.exitScan();
    this.telemetryView.classList.remove('hidden');
    this.scannerView.classList.add('hidden');
    this.kinematicLab.classList.toggle('hidden', mode !== 'kinematics');

    if (mode === 'exploded') {
      this.explodeRng.value = '88';
      this.explodeVal.textContent = '88%';
      this.sim.setExplodeTarget(0.88);
      this.sceneManager.flyTo([26, 8, 30], [0, 0, -3.5], 0.8);
    } else if (mode === 'assembly') {
      if (parseInt(this.explodeRng.value, 10) > 0) {
        this.explodeRng.value = '0';
        this.explodeVal.textContent = '0%';
        this.sim.setExplodeTarget(0);
      }
    } else if (mode === 'kinematics') {
      this.assembly.setLayerVisibility({ backPlate: false });
      (document.getElementById('vis-back-plate') as HTMLInputElement).checked = false;
      this.sceneManager.applyPreset('epicyclic');
    }
  }

  openScannerForPart(partId: string) {
    this.selectedPartId = partId;
    this.currentMode = 'scanner';
    document.querySelectorAll<HTMLButtonElement>('.mode-switch button').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === 'scanner');
    });
    this.telemetryView.classList.add('hidden');
    this.scannerView.classList.remove('hidden');
    this.kinematicLab.classList.add('hidden');
    this.scanner.enterScan(partId);
    this.renderDossier(partId);
    this.renderPartsList();
  }

  private renderPartsList() {
    const filtered = PARTS_CATALOG.filter((p) => {
      if (this.activeSubsystem !== 'all' && p.subsystem !== this.activeSubsystem) return false;
      if (this.searchQuery) {
        const hay = `${p.code} ${p.name} ${p.greekLabel} ${p.teeth ?? ''}`.toLowerCase();
        if (!hay.includes(this.searchQuery)) return false;
      }
      return true;
    });

    this.partCountEl.textContent = `${filtered.length}`;
    this.partsListEl.innerHTML = '';

    for (const p of filtered) {
      const row = document.createElement('div');
      row.className = `part-item${p.id === this.selectedPartId && this.currentMode === 'scanner' ? ' active' : ''}`;
      const dotCls = isConfirmedFragment(p.preservation) ? 'frag' : 'recon';
      const subColor = SUBSYSTEM_LABELS[p.subsystem].color;
      row.innerHTML = `
        <div class="part-left">
          <span class="part-code" style="color:${subColor}">${p.code}</span>
          <span class="part-name" title="${p.name}">${p.name}</span>
        </div>
        <div class="part-right">
          ${p.teeth ? `<span class="teeth-badge">${p.teeth}T</span>` : ''}
          <span class="dot ${dotCls}" title="${p.preservation}"></span>
        </div>
      `;
      row.addEventListener('click', () => {
        this.openScannerForPart(p.id);
      });
      this.partsListEl.appendChild(row);
    }
  }

  private renderDossier(partId: string) {
    const idx = PARTS_CATALOG.findIndex((p) => p.id === partId);
    const p = PARTS_BY_ID[partId];
    if (!p) return;

    document.getElementById('scan-index')!.textContent = `${idx + 1} / ${PARTS_CATALOG.length}`;
    document.getElementById('dos-code')!.textContent = p.code;
    document.getElementById('dos-pres')!.textContent = p.preservation;
    document.getElementById('dos-name')!.textContent = p.name;
    document.getElementById('dos-greek')!.textContent = p.greekLabel;
    document.getElementById('dos-teeth')!.textContent = p.teeth ? `${p.teeth}` : 'N/A';
    document.getElementById('dos-dia')!.textContent = p.pitchDiameterMm ? `${p.pitchDiameterMm.toFixed(1)} mm` : '—';
    document.getElementById('dos-mod')!.textContent = p.moduleMm ? `${p.moduleMm.toFixed(2)} mm` : '—';
    document.getElementById('dos-thick')!.textContent = `${p.thicknessMm.toFixed(1)} mm`;
    document.getElementById('dos-ratio')!.textContent = p.exactRatioStr;
    document.getElementById('dos-mech')!.textContent = p.mechanicalFunction;
    document.getElementById('dos-astro')!.textContent = p.astronomicalPurpose;
    document.getElementById('dos-evid')!.textContent = p.evidenceNotes;

    const fillChain = (elId: string, ids: string[]) => {
      const container = document.getElementById(elId)!;
      container.innerHTML = '';
      if (ids.length === 0) {
        container.innerHTML = '<span class="teeth-badge">None (terminal)</span>';
        return;
      }
      for (const id of ids) {
        const target = PARTS_BY_ID[id];
        if (!target) continue;
        const btn = document.createElement('button');
        btn.className = 'chain-chip';
        btn.textContent = target.code;
        btn.title = target.name;
        btn.addEventListener('click', () => this.openScannerForPart(id));
        container.appendChild(btn);
      }
    };
    fillChain('dos-in', p.meshingInputs);
    fillChain('dos-out', p.meshingOutputs);
  }

  updateFrame(state: MechanismState, tel: AstronomicalTelemetry) {
    // Sync SVG hand crank rotation
    this.crankVisualAngle = ((state.crankAngleX * 180) / Math.PI) % 360;
    this.crankArmG.setAttribute('transform', `rotate(${this.crankVisualAngle.toFixed(1)} 32 32)`);

    // Update live shaft angle inside Scanner Dossier
    if (this.currentMode === 'scanner') {
      const angRad = state.gearDeltaAngles[this.selectedPartId];
      const angleEl = document.getElementById('dos-angle');
      if (angleEl) {
        if (angRad !== undefined) {
          const deg = (((angRad * 180) / Math.PI) % 360 + 360) % 360;
          angleEl.textContent = `${deg.toFixed(1)}° (${(angRad / (Math.PI * 2)).toFixed(2)} rev)`;
        } else {
          angleEl.textContent = 'Stationary / Dial-coupled';
        }
      }
      return;
    }

    // Update Kinematic Lab charts live
    if (this.currentMode === 'kinematics') {
      this.charts.render(state);
    }

    // Update Telemetry Panel
    document.getElementById('tel-year')!.textContent = tel.historicalYearLabel;
    document.getElementById('tel-egypt')!.textContent = `${tel.egyptianDay} ${tel.egyptianMonthName}`;
    document.getElementById('tel-ring-off')!.textContent = `${tel.calendarOffsetDays >= 0 ? '+' : ''}${tel.calendarOffsetDays}d`;
    document.getElementById('tel-sun')!.textContent =
      `${tel.sunZodiac.symbol} ${tel.sunZodiac.english} ${tel.sunZodiac.degInSign.toFixed(1)}°`;
    document.getElementById('tel-parapegma')!.textContent = `[${tel.parapegma.letter}] ${tel.parapegma.event}`;

    document.getElementById('tel-moon')!.textContent =
      `${tel.moonZodiac.symbol} ${tel.moonZodiac.english} ${tel.moonZodiac.degInSign.toFixed(1)}°`;
    document.getElementById('tel-moon-phase')!.textContent = tel.moonPhaseName;
    document.getElementById('tel-moon-pct')!.textContent = `${tel.moonPhasePct.toFixed(0)}%`;
    this.updateMoonSVG(tel.moonElongationDeg);

    document.getElementById('tel-anomaly')!.textContent =
      `${tel.moonAnomalyDeg >= 0 ? '+' : ''}${tel.moonAnomalyDeg.toFixed(2)}°`;
    const pct = 50 + Math.max(-46, Math.min(46, (tel.moonAnomalyDeg / 6.2) * 46));
    (document.getElementById('tel-anomaly-needle') as HTMLElement).style.left = `${pct.toFixed(1)}%`;

    document.getElementById('tel-metonic')!.textContent = `Yr ${tel.metonicYear}/19 · T${tel.metonicTurn}`;
    document.getElementById('tel-corinthian')!.textContent = tel.corinthianMonthName;
    document.getElementById('tel-olympiad')!.textContent = `#${tel.olympiadNumber} Y${tel.olympiadYear} ${tel.olympiadFestivals.split('&')[0].trim()}`;
    document.getElementById('tel-callippic')!.textContent = `${tel.callippicQuarter} · Yr ${tel.callippicYear}/76`;
    document.getElementById('tel-saros')!.textContent = `${tel.sarosCell}/223 · T${tel.sarosTurn}`;
    document.getElementById('tel-exeligmos')!.textContent = `+${tel.exeligmosHours}h`;

    // Eclipse alert card
    const eclCard = document.getElementById('eclipse-card')!;
    if (tel.activeEclipse) {
      eclCard.classList.remove('hidden');
      document.getElementById('ecl-glyph')!.textContent = tel.activeEclipse.glyph.glyph;
      document.getElementById('ecl-title')!.textContent = tel.activeEclipse.label;
      document.getElementById('ecl-meta')!.textContent =
        `Cell ${tel.activeEclipse.cellNumber}/223 · ${String(tel.activeEclipse.correctedHour).padStart(2, '0')}:00 (+${tel.activeEclipse.exeligmosOffset}h)`;
    } else {
      eclCard.classList.add('hidden');
    }

    // Planets readout
    const pList = document.getElementById('tel-planets')!;
    pList.innerHTML = tel.planets
      .map(
        (p) => `
        <div class="planet-row">
          <span class="planet-name">
            <span class="planet-sym">${p.symbol}</span>
            <span>${p.name}</span>
            ${p.isRetrograde ? '<span class="retro-badge">℞</span>' : ''}
          </span>
          <span class="mono">${p.zodiac.symbol} ${p.zodiac.english.slice(0, 3)} ${p.zodiac.degInSign.toFixed(0)}°</span>
        </div>`
      )
      .join('');
  }

  private updateMoonSVG(elongDeg: number) {
    // Draw authentic lit terminator inside r=15 circle centered at (18, 18)
    const rad = (elongDeg * Math.PI) / 180;
    const rx = Math.abs(Math.cos(rad)) * 15;
    const waxing = elongDeg < 180;
    const sweepOuter = waxing ? 1 : 0;
    const sweepInner = elongDeg < 90 || (elongDeg >= 180 && elongDeg < 270) ? (waxing ? 0 : 1) : waxing ? 1 : 0;
    const d = `M 18 3 A 15 15 0 0 ${sweepOuter} 18 33 A ${rx.toFixed(2)} 15 0 0 ${sweepInner} 18 3 Z`;
    document.getElementById('moon-lit-path')!.setAttribute('d', d);
  }
}
