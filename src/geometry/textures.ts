/**
 * High-resolution procedural CanvasTexture generators (100% offline, zero external URLs).
 * Produces:
 *   - Burnished Hellenistic bronze, oxidized malachite patina, and Mediterranean cedar PBR maps
 *   - Front Zodiac scale ring (360° ticks, Greek constellation names, Parapegma letters)
 *   - Rotating 365-day Egyptian calendar ring
 *   - Upper & Lower Front Parapegma star almanac plaques
 *   - Back door & Front door Greek inscriptions
 *   - Upper Back 5-turn Metonic spiral + Olympiad & Callippic sub-dials (oriented for -Z Back viewer!)
 *   - Lower Back 4-turn Saros spiral (with 51 Σ/Η eclipse glyphs!) + Exeligmos sub-dial
 */

import * as THREE from 'three';
import { AXES, SPIRAL_SPECS, spiralPoint } from '../data/gearLayout';
import {
  CORINTHIAN_MONTHS,
  EGYPTIAN_MONTHS,
  METONIC_INTERCALARY_YEARS,
  OLYMPIAD_QUARTERS,
  PARAPEGMA_ENTRIES,
  SAROS_GLYPH_MAP,
  ZODIAC_SIGNS,
} from '../data/historicalEpochs';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor = true,
  anisotropy = 8
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random for reproducible grain
function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export interface MaterialMaps {
  bronzeBump: THREE.CanvasTexture;
  bronzeRough: THREE.CanvasTexture;
  patinaColor: THREE.CanvasTexture;
  patinaBump: THREE.CanvasTexture;
  woodColor: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  moonPhaseMap: THREE.CanvasTexture;
}

export function createSurfaceMaps(): MaterialMaps {
  // Brushed bronze concentric bump & roughness
  const [bbC, bb] = makeCanvas(512, 512);
  const [brC, br] = makeCanvas(512, 512);
  bb.fillStyle = '#808080';
  bb.fillRect(0, 0, 512, 512);
  br.fillStyle = '#606060';
  br.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 650; i++) {
    const r = i * 0.6;
    const tone = 112 + Math.floor(hash2(i, 3) * 32);
    bb.strokeStyle = `rgb(${tone},${tone},${tone})`;
    bb.lineWidth = 1.2;
    bb.beginPath();
    bb.arc(256, 256, r, 0, Math.PI * 2);
    bb.stroke();

    const rt = 75 + Math.floor(hash2(i, 9) * 58);
    br.strokeStyle = `rgb(${rt},${rt},${rt})`;
    br.lineWidth = 1.4;
    br.beginPath();
    br.arc(256, 256, r, 0, Math.PI * 2);
    br.stroke();
  }
  // Fine hand-filing cross scratches
  bb.strokeStyle = 'rgba(200,200,200,0.08)';
  for (let i = 0; i < 180; i++) {
    const x = hash2(i, 1) * 512;
    const y = hash2(i, 2) * 512;
    const len = 30 + hash2(i, 4) * 90;
    const ang = hash2(i, 5) * Math.PI * 2;
    bb.beginPath();
    bb.moveTo(x, y);
    bb.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bb.stroke();
  }

  const bronzeBump = finalizeTexture(bbC, false, 4);
  bronzeBump.wrapS = bronzeBump.wrapT = THREE.RepeatWrapping;
  const bronzeRough = finalizeTexture(brC, false, 4);
  bronzeRough.wrapS = bronzeRough.wrapT = THREE.RepeatWrapping;

  // Archaeological oxidized malachite/verdigris patina map
  const [pcC, pc] = makeCanvas(512, 512);
  const [pbC, pb] = makeCanvas(512, 512);
  pc.fillStyle = '#486b5e';
  pc.fillRect(0, 0, 512, 512);
  pb.fillStyle = '#808080';
  pb.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2200; i++) {
    const x = hash2(i, 11) * 512;
    const y = hash2(i, 13) * 512;
    const rad = 2 + hash2(i, 17) * 18;
    const pick = hash2(i, 19);
    if (pick < 0.4) pc.fillStyle = 'rgba(92,135,112,0.22)';
    else if (pick < 0.72) pc.fillStyle = 'rgba(54,82,72,0.25)';
    else if (pick < 0.9) pc.fillStyle = 'rgba(116,90,62,0.20)';
    else pc.fillStyle = 'rgba(140,178,154,0.16)';
    pc.beginPath();
    pc.arc(x, y, rad, 0, Math.PI * 2);
    pc.fill();

    const bt = Math.floor(80 + pick * 110);
    pb.fillStyle = `rgba(${bt},${bt},${bt},0.22)`;
    pb.beginPath();
    pb.arc(x, y, rad * 0.7, 0, Math.PI * 2);
    pb.fill();
  }
  const patinaColor = finalizeTexture(pcC, true, 4);
  patinaColor.wrapS = patinaColor.wrapT = THREE.RepeatWrapping;
  const patinaBump = finalizeTexture(pbC, false, 4);
  patinaBump.wrapS = patinaBump.wrapT = THREE.RepeatWrapping;

  // Mediterranean cedar / dark walnut wood
  const [wcC, wc] = makeCanvas(512, 512);
  const [wbC, wb] = makeCanvas(512, 512);
  wc.fillStyle = '#3d281a';
  wc.fillRect(0, 0, 512, 512);
  wb.fillStyle = '#7c7c7c';
  wb.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 1) {
    const wave = Math.sin(x * 0.08) * 10 + Math.sin(x * 0.23) * 4;
    const tone = hash2(x, 7);
    const r = 52 + Math.floor(tone * 24 + wave * 0.7);
    const g = 33 + Math.floor(tone * 14 + wave * 0.45);
    const b = 20 + Math.floor(tone * 10 + wave * 0.25);
    wc.fillStyle = `rgb(${r},${g},${b})`;
    wc.fillRect(x, 0, 1, 512);
    const bt = Math.floor(110 + tone * 40 + wave * 1.1);
    wb.fillStyle = `rgb(${bt},${bt},${bt})`;
    wb.fillRect(x, 0, 1, 512);
  }
  const woodColor = finalizeTexture(wcC, true, 4);
  woodColor.wrapS = woodColor.wrapT = THREE.RepeatWrapping;
  const woodBump = finalizeTexture(wbC, false, 4);
  woodBump.wrapS = woodBump.wrapT = THREE.RepeatWrapping;

  // Half-silvered, half-blackened Moon Phase sphere texture (vertical meridian split)
  const [mC, mc] = makeCanvas(512, 256);
  mc.fillStyle = '#191d26';
  mc.fillRect(0, 0, 512, 256);
  mc.fillStyle = '#dde3ec';
  mc.fillRect(0, 0, 256, 256);
  // Subtle hammered sheen on silver half
  for (let i = 0; i < 400; i++) {
    const x = hash2(i, 21) * 256;
    const y = hash2(i, 23) * 256;
    mc.fillStyle = `rgba(255,255,255,${0.05 + hash2(i, 29) * 0.1})`;
    mc.beginPath();
    mc.arc(x, y, 2 + hash2(i, 31) * 6, 0, Math.PI * 2);
    mc.fill();
  }
  // Thin gold meridian seam
  mc.fillStyle = '#c89b4e';
  mc.fillRect(253, 0, 6, 256);
  const moonPhaseMap = finalizeTexture(mC, true, 4);

  return { bronzeBump, bronzeRough, patinaColor, patinaBump, woodColor, woodBump, moonPhaseMap };
}

/**
 * Helper to fill a bronze dial baseplate with subtle radial brushing and edge darkening.
 */
function paintBronzeDialBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cx: number,
  cy: number,
  maxR: number
) {
  const grad = ctx.createRadialGradient(cx, cy, maxR * 0.08, cx, cy, maxR);
  grad.addColorStop(0, '#c89b52');
  grad.addColorStop(0.55, '#b6863f');
  grad.addColorStop(1, '#8c632c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine concentric lathe rings
  for (let r = 8; r < maxR; r += 3) {
    const a = 0.03 + hash2(r, 41) * 0.04;
    ctx.strokeStyle = hash2(r, 43) > 0.5 ? `rgba(255,232,185,${a})` : `rgba(40,26,10,${a})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/**
 * Front fixed Zodiac dial plate (2048x2048), mapped onto a circular ring plane.
 * Radius mapping: outer UV radius 0.5 = physical outerR (7.25 cm).
 * 0° Aries starts at top (+Y) and advances CLOCKWISE looking from +Z.
 */
export function createZodiacPlateTexture(): THREE.CanvasTexture {
  const S = 2048;
  const [c, ctx] = makeCanvas(S, S);
  const cx = S / 2;
  const cy = S / 2;
  const outerR = 7.25;
  const px = (cm: number) => (cm / outerR) * (S * 0.485);

  paintBronzeDialBase(ctx, S, S, cx, cy, S * 0.72);

  // Inner recessed dark oxidized cosmos band border
  const rInnerZod = px(5.65);
  const rMidZod = px(6.55);
  const rOuterZod = px(7.15);

  ctx.strokeStyle = '#2d1e0c';
  ctx.lineWidth = 5;
  for (const r of [rInnerZod, rMidZod, rOuterZod, px(5.88)]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Slight recessed highlight band for Zodiac names
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rMidZod, 0, Math.PI * 2);
  ctx.arc(cx, cy, rInnerZod, 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(28,18,7,0.18)';
  ctx.fill();
  ctx.restore();

  // 360 degree tick marks (clockwise from top +Y -> canvas angle = -Math.PI/2 + deg*rad)
  for (let d = 0; d < 360; d++) {
    const a = -Math.PI / 2 + (d * Math.PI) / 180;
    const isSign = d % 30 === 0;
    const isTen = d % 10 === 0;
    const isFive = d % 5 === 0;
    const r0 = rInnerZod;
    const r1 = isSign ? rMidZod : isTen ? px(5.96) : isFive ? px(5.89) : px(5.8);
    ctx.strokeStyle = isSign ? '#1b1106' : '#2a1b0a';
    ctx.lineWidth = isSign ? 5 : isTen ? 3 : isFive ? 2.2 : 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Greek Zodiac sign labels & Parapegma letters
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const sign of ZODIAC_SIGNS) {
    const midDeg = sign.startDeg + 15;
    const a = -Math.PI / 2 + (midDeg * Math.PI) / 180;
    const rText = px(6.24);
    ctx.save();
    ctx.translate(cx + Math.cos(a) * rText, cy + Math.sin(a) * rText);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = '#1b1105';
    ctx.font = 'bold 40px "Georgia", "Times New Roman", serif';
    ctx.fillText(sign.greek, 0, -2);
    ctx.restore();

    const rSym = px(6.84);
    ctx.save();
    ctx.translate(cx + Math.cos(a) * rSym, cy + Math.sin(a) * rSym);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = '#2d1c08';
    ctx.font = 'bold 34px "Segoe UI Symbol", serif';
    ctx.fillText(`${sign.symbol}  ${sign.parapegmaLetter}`, 0, 0);
    ctx.restore();
  }

  // Parapegma ticks inside outer border
  for (const p of PARAPEGMA_ENTRIES) {
    const a = -Math.PI / 2 + (p.zodiacDeg * Math.PI) / 180;
    ctx.strokeStyle = '#6c2f18';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rMidZod, cy + Math.sin(a) * rMidZod);
    ctx.lineTo(cx + Math.cos(a) * rOuterZod, cy + Math.sin(a) * rOuterZod);
    ctx.stroke();
  }

  return finalizeTexture(c, true, 8);
}

/**
 * Separate movable 365-day Egyptian Calendar Ring (2048x2048 transparent interior).
 * Maps cleanly onto RingGeometry(7.22, 8.20) so it rotates physically when calibrated!
 */
export function createEgyptianRingTexture(): THREE.CanvasTexture {
  const S = 2048;
  const [c, ctx] = makeCanvas(S, S);
  const cx = S / 2;
  const cy = S / 2;
  const outerR = 8.2;
  const px = (cm: number) => (cm / outerR) * (S * 0.49);

  // Fill ring band
  ctx.clearRect(0, 0, S, S);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, px(8.18), 0, Math.PI * 2);
  ctx.arc(cx, cy, px(7.18), 0, Math.PI * 2, true);
  const g = ctx.createRadialGradient(cx, cy, px(7.15), cx, cy, px(8.2));
  g.addColorStop(0, '#a87b39');
  g.addColorStop(0.5, '#d1a357');
  g.addColorStop(1, '#8c6129');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();

  // Outer & inner groove borders
  ctx.strokeStyle = '#241708';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, px(7.2), 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, px(8.15), 0, Math.PI * 2);
  ctx.stroke();

  // 365 day calibration pin holes & tick marks
  for (let d = 0; d < 365; d++) {
    const a = -Math.PI / 2 + (d / 365) * Math.PI * 2;
    const isMonthStart = d < 360 ? d % 30 === 0 : d === 360;
    const isFive = d % 5 === 0;
    const r0 = px(7.2);
    const r1 = isMonthStart ? px(8.14) : isFive ? px(7.48) : px(7.38);
    ctx.strokeStyle = isMonthStart ? '#1a1004' : '#2d1c0a';
    ctx.lineWidth = isMonthStart ? 4.5 : isFive ? 2.4 : 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();

    // Small indexing pin hole on outer rim (verified in Fragment C!)
    const rp = px(7.98);
    ctx.fillStyle = '#171009';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rp, cy + Math.sin(a) * rp, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Month names
  let dayCursor = 0;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const m of EGYPTIAN_MONTHS) {
    const midDay = dayCursor + m.days / 2;
    const a = -Math.PI / 2 + (midDay / 365) * Math.PI * 2;
    const rText = px(7.66);
    ctx.save();
    ctx.translate(cx + Math.cos(a) * rText, cy + Math.sin(a) * rText);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = '#1b1105';
    ctx.font = m.days === 5 ? 'bold 17px "Georgia", serif' : 'bold 31px "Georgia", serif';
    ctx.fillText(m.days === 5 ? 'ΕΠΑΓ.' : m.greek, 0, 0);
    ctx.restore();
    dayCursor += m.days;
  }

  return finalizeTexture(c, true, 8);
}

/**
 * Engraved bronze Greek inscription plaque (Parapegma plates & Front/Back doors).
 */
export function createInscriptionTexture(
  title: string,
  lines: string[],
  widthPx = 1024,
  heightPx = 512,
  bgTone: 'bronze' | 'wood' = 'bronze'
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(widthPx, heightPx);
  if (bgTone === 'bronze') {
    const g = ctx.createLinearGradient(0, 0, widthPx, heightPx);
    g.addColorStop(0, '#c0924b');
    g.addColorStop(0.5, '#a77836');
    g.addColorStop(1, '#8c612a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, widthPx, heightPx);
    // Double border groove
    ctx.strokeStyle = '#2c1c09';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, widthPx - 36, heightPx - 36);
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, widthPx - 60, heightPx - 60);
  } else {
    ctx.fillStyle = '#382416';
    ctx.fillRect(0, 0, widthPx, heightPx);
    for (let x = 0; x < widthPx; x += 2) {
      const a = 0.05 + hash2(x, 77) * 0.08;
      ctx.fillStyle = `rgba(20,10,5,${a})`;
      ctx.fillRect(x, 0, 2, heightPx);
    }
    // Inset bronze inscription tablet
    ctx.fillStyle = '#8b6533';
    ctx.fillRect(58, 70, widthPx - 116, heightPx - 140);
    ctx.strokeStyle = '#2a1a08';
    ctx.lineWidth = 6;
    ctx.strokeRect(58, 70, widthPx - 116, heightPx - 140);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1b1106';
  ctx.font = `bold ${bgTone === 'wood' ? 40 : 34}px "Georgia", serif`;
  ctx.fillText(title, widthPx / 2, bgTone === 'wood' ? 128 : 74);

  // Subtle rule
  ctx.strokeStyle = 'rgba(27,17,6,0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(92, bgTone === 'wood' ? 166 : 106);
  ctx.lineTo(widthPx - 92, bgTone === 'wood' ? 166 : 106);
  ctx.stroke();

  ctx.textAlign = 'left';
  const startY = bgTone === 'wood' ? 214 : 148;
  const lineH = Math.min(48, ((bgTone === 'wood' ? heightPx - 290 : heightPx - 190) / Math.max(1, lines.length)));
  ctx.font = `600 ${Math.max(19, Math.min(28, lineH * 0.66))}px "Georgia", serif`;
  lines.forEach((line, idx) => {
    const y = startY + idx * lineH;
    ctx.fillStyle = 'rgba(255,230,175,0.22)';
    ctx.fillText(line, 92, y + 1.5);
    ctx.fillStyle = '#1a1005';
    ctx.fillText(line, 90, y);
  });

  return finalizeTexture(c, true, 8);
}

/**
 * Helper to draw one engraved Archimedes spiral dial directly in back-plate canvas coords.
 * NOTE on Back Face orientation:
 *   The back plate PlaneGeometry is rotated rotateY(Math.PI) so it faces -Z.
 *   Therefore, looking directly at the Back Face (-Z -> +Z):
 *     canvas +X maps to world -X (viewer RIGHT!)
 *     canvas +Y maps to world -Y (viewer DOWN!)
 *   Let's verify spiral angle:
 *     In world space, spiralPoint(u) produces (x, y) around +Z increasing CCW in XY = CW on Back Face!
 *     In rotated PlaneGeometry (rotateY(Math.PI)): local (lx, ly) maps to world (-lx, +ly).
 *     Canvas UV maps: canvasX = (0.5 + lx/W)*S = (0.5 - wx/W)*S, canvasY = (0.5 - wy/H)*S!
 *     This guarantees PERFECT pixel-to-millimeter lock between engraved glyphs and the 3D sliding pointer!
 */
export function createBackPlateTexture(kind: 'metonic' | 'saros'): THREE.CanvasTexture {
  const S = 2048;
  const [c, ctx] = makeCanvas(S, S);
  const plateW = 13.2; // cm (square 1:1 isotropic UV match with 2048x2048 canvas)
  const plateH = 13.2; // cm
  const centerWorld = kind === 'metonic' ? AXES.N : AXES.G;

  // Map local world offset (wx - centerWorld.x, wy - centerWorld.y) -> canvas (px, py)
  const toCanvas = (wx: number, wy: number): [number, number] => {
    const lx = -(wx - centerWorld.x); // PlaneGeometry rotated PI around Y
    const ly = wy - centerWorld.y;
    const u = 0.5 + lx / plateW;
    const v = 0.5 - ly / plateH;
    return [u * S, v * S];
  };
  const scalePx = S / plateW;

  paintBronzeDialBase(ctx, S, S, S / 2, S / 2, S * 0.72);

  // Ornamental rectangular frame border & corner rivets
  ctx.strokeStyle = '#2d1c08';
  ctx.lineWidth = 8;
  ctx.strokeRect(36, 36, S - 72, S - 72);
  ctx.lineWidth = 3;
  ctx.strokeRect(54, 54, S - 108, S - 108);

  const spec = SPIRAL_SPECS[kind];
  const { turns, totalCells, rInner, rOuter, startAngle } = spec;
  const drTurn = (rOuter - rInner) / turns;

  // Header inscription along top edge
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1b1106';
  ctx.font = 'bold 48px "Georgia", serif';
  ctx.fillText(
    kind === 'metonic' ? 'ΜΕΤΩΝΙΚΟΣ ΚΥΚΛΟΣ · 235 ΜΗΝΕΣ' : 'ΣΑΡΟΣ ΕΚΛΕΙΨΕΙΣ · 223 ΜΗΝΕΣ',
    S / 2,
    108
  );

  // Draw spiral boundary walls
  const drawSpiralCurve = (radiusOffset: number, lineWidth: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    const steps = 640;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const p = spiralPoint(u, turns, rInner + radiusOffset, rOuter + radiusOffset, startAngle);
      const [cx, cy] = toCanvas(centerWorld.x + p.x, centerWorld.y + p.y);
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  };

  drawSpiralCurve(-drTurn * 0.5, 6, '#1f1306');
  drawSpiralCurve(drTurn * 0.5, 6, '#1f1306');

  // Subdivide cells & engrave Corinthian month names / Saros eclipse glyphs
  for (let cell = 0; cell < totalCells; cell++) {
    const u0 = cell / totalCells;
    const uMid = (cell + 0.5) / totalCells;
    const p0 = spiralPoint(u0, turns, rInner, rOuter, startAngle);
    const pIn = spiralPoint(u0, turns, rInner - drTurn * 0.5, rOuter - drTurn * 0.5, startAngle);
    const pOut = spiralPoint(u0, turns, rInner + drTurn * 0.5, rOuter + drTurn * 0.5, startAngle);

    // Cell radial divider
    const [ix, iy] = toCanvas(centerWorld.x + pIn.x, centerWorld.y + pIn.y);
    const [ox, oy] = toCanvas(centerWorld.x + pOut.x, centerWorld.y + pOut.y);
    ctx.strokeStyle = 'rgba(28,17,5,0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ix, iy);
    ctx.lineTo(ox, oy);
    ctx.stroke();

    const pMid = spiralPoint(uMid, turns, rInner, rOuter, startAngle);
    const [mx, my] = toCanvas(centerWorld.x + pMid.x, centerWorld.y + pMid.y);

    // Highlight active Metonic intercalary years or Saros eclipse glyphs
    if (kind === 'metonic') {
      const mInfo = CORINTHIAN_MONTHS[cell % 12];
      const yr = Math.floor((cell * 19) / 235) + 1;
      const isIntercalary = METONIC_INTERCALARY_YEARS.has(yr) && cell % 12 === 0;
      if (isIntercalary) {
        ctx.fillStyle = 'rgba(42,102,68,0.22)';
        ctx.beginPath();
        ctx.arc(mx, my, drTurn * scalePx * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(pMid.angle - Math.PI / 2);
      ctx.fillStyle = '#1b1105';
      ctx.font = 'bold 17px "Georgia", serif';
      ctx.fillText(mInfo.abbrev, 0, -5);
      ctx.font = '600 13px "Georgia", serif';
      ctx.fillStyle = '#3c250c';
      ctx.fillText(`${yr}`, 0, 12);
      ctx.restore();
    } else {
      const glyph = SAROS_GLYPH_MAP.get(cell);
      if (glyph) {
        ctx.fillStyle =
          glyph.type === 'S'
            ? 'rgba(182,78,34,0.34)'
            : glyph.type === 'L'
              ? 'rgba(30,52,72,0.34)'
              : 'rgba(155,44,44,0.40)';
        ctx.beginPath();
        ctx.arc(mx, my, drTurn * scalePx * 0.42, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(pMid.angle - Math.PI / 2);
        ctx.fillStyle = '#140c04';
        ctx.font = 'bold 26px "Georgia", serif';
        ctx.fillText(glyph.glyph, 0, -6);
        ctx.font = 'bold 16px "Georgia", serif';
        ctx.fillText(`${glyph.baseHour}h`, 0, 15);
        ctx.restore();
      } else if (cell % 10 === 0) {
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(pMid.angle - Math.PI / 2);
        ctx.fillStyle = 'rgba(28,17,5,0.6)';
        ctx.font = '600 15px "Georgia", serif';
        ctx.fillText(`${cell + 1}`, 0, 0);
        ctx.restore();
      }
    }
    void p0;
  }

  // Draw nested subsidiary dials at their exact gear axes!
  const drawSubDial = (
    axisWorld: { x: number; y: number },
    radiusCm: number,
    title: string,
    sectors: string[],
    subNote: string,
    ccw = false
  ) => {
    const [sx, sy] = toCanvas(axisWorld.x, axisWorld.y);
    const sr = radiusCm * scalePx;

    ctx.fillStyle = '#a47738';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1106';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, sr * 0.86, 0, Math.PI * 2);
    ctx.stroke();

    sectors.forEach((label, idx) => {
      const a = ccw
        ? -Math.PI / 2 - (idx / sectors.length) * Math.PI * 2
        : -Math.PI / 2 + (idx / sectors.length) * Math.PI * 2;
      ctx.strokeStyle = '#1e1206';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(a) * sr, sy + Math.sin(a) * sr);
      ctx.stroke();

      const midA = ccw ? a - Math.PI / sectors.length : a + Math.PI / sectors.length;
      ctx.save();
      ctx.translate(sx + Math.cos(midA) * sr * 0.56, sy + Math.sin(midA) * sr * 0.56);
      ctx.fillStyle = '#140c04';
      ctx.font = `bold ${sectors.length === 3 ? 28 : 22}px "Georgia", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0);
      ctx.restore();
    });

    ctx.fillStyle = '#1b1106';
    ctx.font = 'bold 26px "Georgia", serif';
    ctx.fillText(title, sx, sy - sr - 24);
    ctx.font = '600 18px "Georgia", serif';
    ctx.fillText(subNote, sx, sy + sr + 24);
  };

  if (kind === 'metonic') {
    drawSubDial(
      AXES.O,
      1.32,
      'ΟΛΥΜΠΙΑΣ (CCW)',
      OLYMPIAD_QUARTERS.map((q) => q.shortLabel),
      '4-Yr Crown Games',
      true
    );
    drawSubDial(
      AXES.Q,
      1.26,
      'ΚΑΛΛΙΠΠΟΣ',
      ['I', 'II', 'III', 'IV'],
      '76-Yr Grand Cycle'
    );
  } else {
    drawSubDial(AXES.I, 1.32, 'ΕΞΕΛΙΓΜΟΣ', ['0h', 'Η +8h', 'ΙΣ +16h'], '54-Yr Eclipse Shift');
    // Tiny legend badge on opposite side inside Saros spiral
    const [lx, ly] = toCanvas(AXES.G.x + 1.55, AXES.G.y - 1.15);
    ctx.fillStyle = 'rgba(28,17,5,0.14)';
    ctx.fillRect(lx - 135, ly - 58, 270, 116);
    ctx.strokeStyle = '#2d1c08';
    ctx.lineWidth = 3;
    ctx.strokeRect(lx - 135, ly - 58, 270, 116);
    ctx.fillStyle = '#140c04';
    ctx.font = 'bold 24px "Georgia", serif';
    ctx.fillText('Σ : Lunar Eclipse', lx, ly - 24);
    ctx.fillText('Η : Solar Eclipse', lx, ly + 8);
    ctx.fillText('ΣΗ : Dual Season', lx, ly + 40);
  }

  // Central dial rosette hub
  const [hx, hy] = toCanvas(centerWorld.x, centerWorld.y);
  ctx.fillStyle = '#2c1c09';
  ctx.beginPath();
  ctx.arc(hx, hy, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 4;
  ctx.stroke();

  return finalizeTexture(c, true, 8);
}
