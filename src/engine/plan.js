// Settings → plan: an ordered list of operations with exact parameters.
// Both the reference engine (reference.js, CPU, ground truth) and the fast
// path (svg.js) execute this same plan, so they cannot disagree on
// parameters — only on arithmetic, which the accuracy tests measure.
//
// Order follows the light: SCREEN → ROOM → EYES. All operations are in
// linear light and every operation's output is clamped to 0..1 (SVG filter
// primitives clamp each result, so the reference clamps at the same points).

import { MACHADO_2009 } from './machado2009.js';
import { VIENOT_1999, BRETTEL_1997, ACHROMATOPSIA } from './dichromat.js';
import { SCREENS, SURFACES, DEVICES, BLUR_K, HAZY, CONTRAST_SIGMA_DEG, GLARE } from './methods.js';

const LUMA = [0.2126, 0.7152, 0.0722];
const XYZ_TO_RGB = [[3.2404542, -1.5371385, -0.4985314], [-0.969266, 1.8760108, 0.041556], [0.0556434, -0.2040259, 1.0572252]];

// ------------------------------------------------------------ SCREEN + ROOM
export function screenRoom(s) {
  const scr = SCREENS[s.screen.preset];
  const W = scr.peakNits * s.screen.brightness;
  const b = Number.isFinite(scr.contrast) ? 1 / scr.contrast : 0;
  const rho = SURFACES[s.room.surface].rho;
  const Lamb = (s.room.lux * rho) / Math.PI;
  const slope = (W * (1 - b)) / (W + Lamb);
  const intercept = (W * b + Lamb) / (W + Lamb);
  const contrastRatio = W * b + Lamb > 0 ? (W + Lamb) / (W * b + Lamb) : Infinity;
  // Preview only: how bright the screen looks next to a standard screen at
  // full brightness (white = 1). Reflected room light adds to both, so in
  // bright light a dim screen looks washed out rather than dark.
  const Wref = SCREENS.reference.peakNits;
  const gain = Math.min(1, (W + Lamb) / (Wref + Lamb));
  return { W, b, Lamb, slope, intercept, contrastRatio, gamut: scr.gamut, gain };
}

// k is sRGB area coverage; area grows roughly with chroma², so chroma is scaled by √k
export function gamutMatrix(cov) {
  const k = Math.sqrt(cov);
  return [0, 1, 2].map((r) => [0, 1, 2].map((c) => (1 - k) * LUMA[c] + (r === c ? k : 0)));
}

// Kang et al. (2002): chromaticity of a blackbody at temperature T (1667–25000 K).
export function kelvinToXy(T) {
  const t = Math.min(25000, Math.max(1667, T));
  const x = t <= 4000
    ? -0.2661239e9 / t ** 3 - 0.2343589e6 / t ** 2 + 0.8776956e3 / t + 0.17991
    : -3.0258469e9 / t ** 3 + 2.1070379e6 / t ** 2 + 0.2226347e3 / t + 0.24039;
  const y = t <= 2222
    ? -1.1063814 * x ** 3 - 1.3481102 * x ** 2 + 2.18555832 * x - 0.20219683
    : t <= 4000
      ? -0.9549476 * x ** 3 - 1.37418593 * x ** 2 + 2.09137015 * x - 0.16748867
      : 3.081758 * x ** 3 - 5.8733867 * x ** 2 + 3.75112997 * x - 0.37001483;
  return [x, y];
}
function xyToLinearRgb([x, y]) {
  const X = x / y, Y = 1, Z = (1 - x - y) / y;
  return XYZ_TO_RGB.map((r) => r[0] * X + r[1] * Y + r[2] * Z);
}
// Per-channel gains that turn a 6500 K white into a K-kelvin white (max gain 1).
export function warmthGains(K) {
  const a = xyToLinearRgb(kelvinToXy(K)), ref = xyToLinearRgb(kelvinToXy(6500));
  const g = a.map((v, i) => v / ref[i]);
  const m = Math.max(...g);
  return g.map((v) => Math.max(0, v / m));
}

// ------------------------------------------------------------ EYES
export function cvdOp(type, severity) {
  if (MACHADO_2009[type]) {
    const table = MACHADO_2009[type];
    const x = Math.min(1, Math.max(0, severity)) * 10;
    const i = Math.min(9, Math.floor(x)), t = x - i;
    const m = table[i].map((row, r) => row.map((v, c) => v + (table[i + 1][r][c] - v) * t));
    return { op: 'matrix', m, label: `${type} ${severity.toFixed(1)} (Machado 2009)` };
  }
  if (VIENOT_1999[type]) return { op: 'matrix', m: VIENOT_1999[type], label: `${type} (Viénot 1999)` };
  if (BRETTEL_1997[type]) return { op: 'brettel', ...BRETTEL_1997[type], label: `${type} (Brettel 1997)` };
  if (type === 'achromatopsia') return { op: 'matrix', m: ACHROMATOPSIA, label: 'achromatopsia (luminance)' };
  return null;
}

// CSS px per degree of visual angle for the simulated device.
export function pxPerDegree(s) {
  const dev = DEVICES[s.device];
  const dist = s.eyes.distanceCm || dev.distanceCm;
  return ((dist * Math.tan(Math.PI / 180)) / 2.54) * dev.cssPpi;
}
export function blurSigmaPx(s, logmar = s.eyes.logmar) {
  const marArcmin = 10 ** logmar;
  const sigmaArcmin = BLUR_K * Math.sqrt(Math.max(0, marArcmin * marArcmin - 1)); // see methods.js
  return (sigmaArcmin / 60) * pxPerDegree(s);
}

// ------------------------------------------------------------ the plan
export function buildPlan(s) {
  const ops = [];
  const sr = screenRoom(s);
  // SCREEN: what the panel emits (gamut, then night-light warmth) ...
  if (sr.gamut < 1) ops.push({ op: 'matrix', m: gamutMatrix(sr.gamut), label: 'screen gamut (approximation)' });
  const K = s.room.kelvin || 6500;
  if (Math.abs(K - 6500) > 1) { const g = warmthGains(K); ops.push({ op: 'matrix', m: [[g[0], 0, 0], [0, g[1], 0], [0, 0, g[2]]], label: `warmth ${K} K` }); }
  // ... then ROOM: black level and neutral reflected light (the veil stays neutral)
  if (Math.abs(sr.slope - 1) > 1e-6 || sr.intercept > 1e-6) ops.push({ op: 'affine', slope: sr.slope, intercept: sr.intercept, label: 'screen + room' });

  const ppd = pxPerDegree(s);
  if (s.eyes.hazy) ops.push({ op: 'glare', sigma: GLARE.sigmaDeg * ppd, g: GLARE.amount, label: 'veiling glare (hazy lens)' });
  const sA = blurSigmaPx(s), sH = s.eyes.hazy ? blurSigmaPx(s, HAZY.logmar) : 0;
  const sigma = Math.hypot(sA, sH);
  if (sigma > 0.05) ops.push({ op: 'blur', sigma, label: 'acuity blur' });
  const c = s.eyes.contrast * (s.eyes.hazy ? HAZY.contrast : 1);
  if (c < 0.999) ops.push({ op: 'localContrast', c, sigma: CONTRAST_SIGMA_DEG * ppd, gamma: 2.2, label: 'contrast sensitivity' });
  // the lens filters light before it reaches the cones
  if (s.eyes.hazy) ops.push({ op: 'matrix', m: [[HAZY.yellow[0], 0, 0], [0, HAZY.yellow[1], 0], [0, 0, HAZY.yellow[2]]], label: 'lens yellowing' });
  const cvd = cvdOp(s.eyes.cvd, s.eyes.severity);
  if (cvd) ops.push(cvd);
  // DISPLAY (preview only): dim the picture with the screen's brightness. The
  // measurements (simulateColour) skip this step: the eye adapts to a dim
  // screen, so dimming alone costs no legibility; room light already does.
  if (sr.gain < 0.999) ops.push({ op: 'gain', g: sr.gain, label: 'display brightness (preview only)' });
  return { ops, screenRoom: sr };
}
