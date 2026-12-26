/**
 * Live 2D analytical visualizations for the Kinematic Lab:
 *  1. Top-down synchronized cross-section of the k1/k2 pin-and-slot epicyclic pair.
 *  2. Scrolling Hipparchan lunar anomaly equation-of-center oscilloscope (±6.0°).
 */

import { EPICYCLIC } from '../data/gearLayout';
import { solvePinAndSlot, type MechanismState } from '../simulation/kinematics';

export class KinematicCharts {
  private readonly pinCanvas: HTMLCanvasElement;
  private readonly pinCtx: CanvasRenderingContext2D;
  private readonly anomCanvas: HTMLCanvasElement;
  private readonly anomCtx: CanvasRenderingContext2D;
  private readonly readoutEl: HTMLElement;

  constructor() {
    this.pinCanvas = document.getElementById('canvas-pin-slot') as HTMLCanvasElement;
    this.pinCtx = this.pinCanvas.getContext('2d')!;
    this.anomCanvas = document.getElementById('canvas-anomaly') as HTMLCanvasElement;
    this.anomCtx = this.anomCanvas.getContext('2d')!;
    this.readoutEl = document.getElementById('lab-pin-readout')!;
  }

  render(state: MechanismState) {
    this.drawPinSlot(state);
    this.drawAnomalyWave(state);
  }

  private drawPinSlot(state: MechanismState) {
    const ctx = this.pinCtx;
    const w = this.pinCanvas.width;
    const h = this.pinCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, w, h);

    // Coordinate origin near center of k1/k2 eccentric pair
    const cx = w * 0.48;
    const cy = h * 0.5;
    const scale = 58; // px per cm (magnified for crisp teaching view!)

    // Use unphased kinematic angle for pure mechanical geometry clarity
    const k1Ang = state.gearDeltaAngles.k1 ?? 0;
    const sol = solvePinAndSlot(k1Ang);
    const eScaled = EPICYCLIC.eOffset * 3.5 * scale; // visually exaggerate eccentricity slightly? Label accurately!
    // Wait: show TRUE scaled ratio so slot & pin ALWAYS intersect accurately in the diagram!
    const R = EPICYCLIC.rPin * scale;
    const e = EPICYCLIC.eOffset * scale;

    const k1x = cx - e * 0.5;
    const k2x = cx + e * 0.5;

    // k1 disc outline (driver with pin)
    ctx.strokeStyle = 'rgba(212, 163, 89, 0.72)';
    ctx.fillStyle = 'rgba(212, 163, 89, 0.08)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(k1x, cy, 1.38 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // k2 disc outline (offset slotted follower)
    ctx.strokeStyle = 'rgba(78, 205, 196, 0.85)';
    ctx.fillStyle = 'rgba(78, 205, 196, 0.07)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(k2x, cy, 1.48 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // k2 machined radial slot rotating at sol.thetaK2
    ctx.save();
    ctx.translate(k2x, cy);
    ctx.rotate(-sol.thetaK2);
    ctx.strokeStyle = '#4ecdc4';
    ctx.fillStyle = 'rgba(6, 9, 14, 0.9)';
    ctx.lineWidth = 2;
    const s0 = EPICYCLIC.slotInner * scale;
    const s1 = EPICYCLIC.slotOuter * scale;
    const sh = 6.5;
    ctx.beginPath();
    ctx.roundRect(s0, -sh, s1 - s0, sh * 2, sh);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // k1 radial arm and gleaming drive pin riding inside slot
    const pinX = k1x + R * Math.cos(k1Ang);
    const pinY = cy - R * Math.sin(k1Ang);
    ctx.strokeStyle = 'rgba(240, 203, 130, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(k1x, cy);
    ctx.lineTo(pinX, pinY);
    ctx.stroke();

    // Pin dot
    ctx.fillStyle = '#f5d27a';
    ctx.strokeStyle = '#1d1404';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pinX, pinY, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Axis centers
    ctx.fillStyle = '#d4a359';
    ctx.beginPath();
    ctx.arc(k1x, cy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ecdc4';
    ctx.beginPath();
    ctx.arc(k2x, cy, 3, 0, Math.PI * 2);
    ctx.fill();

    // Minimal legend
    ctx.font = '10px monospace';
    ctx.fillStyle = '#d4a359';
    ctx.fillText('k1 (pin)', 10, 16);
    ctx.fillStyle = '#4ecdc4';
    ctx.fillText('k2 (slot, +1.15mm offset)', 10, 30);

    const deg = (sol.deltaPhi * 180) / Math.PI;
    this.readoutEl.textContent = `e = 1.15 mm · R = 11.0 mm · Δφ = ${deg >= 0 ? '+' : ''}${deg.toFixed(2)}°`;
    void eScaled;
  }

  private drawAnomalyWave(state: MechanismState) {
    const ctx = this.anomCtx;
    const w = this.anomCanvas.width;
    const h = this.anomCanvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#070a10';
    ctx.fillRect(0, 0, w, h);

    const padL = 34;
    const padR = 12;
    const padT = 18;
    const padB = 24;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const midY = padT + plotH / 2;

    // Horizontal grid
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (const deg of [-6, -3, 0, 3, 6]) {
      const y = midY - (deg / 7) * (plotH / 2);
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
      ctx.fillStyle = '#7e8a9c';
      ctx.font = '9.5px monospace';
      ctx.fillText(`${deg > 0 ? '+' : ''}${deg}°`, 4, y + 3);
    }

    // Plot exact Hipparchan equation of center curve over 1 anomalistic month (0..2π)
    ctx.strokeStyle = '#4ecdc4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const samples = 120;
    for (let i = 0; i <= samples; i++) {
      const th = (i / samples) * Math.PI * 2;
      const sol = solvePinAndSlot(th);
      const deg = (sol.deltaPhi * 180) / Math.PI;
      const x = padL + (i / samples) * plotW;
      const y = midY - (deg / 7) * (plotH / 2);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Active marker dot locked to current 3D mechanism phase
    const rawK1 = ((state.gearDeltaAngles.k1 ?? 0) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const curDeg = (state.anomalyRad * 180) / Math.PI;
    const mx = padL + (rawK1 / (Math.PI * 2)) * plotW;
    const my = midY - (curDeg / 7) * (plotH / 2);

    ctx.strokeStyle = 'rgba(212,163,89,0.55)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(mx, padT);
    ctx.lineTo(mx, padT + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#f5d27a';
    ctx.beginPath();
    ctx.arc(mx, my, 5, 0, Math.PI * 2);
    ctx.fill();

    // X-axis label
    ctx.fillStyle = '#8b97aa';
    ctx.font = '10px monospace';
    ctx.fillText('0°', padL, h - 7);
    ctx.fillText('Anomalistic Month (27.55 d)', padL + 58, h - 7);
    ctx.fillText('360°', w - padR - 26, h - 7);
  }
}
