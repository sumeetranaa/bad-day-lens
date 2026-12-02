// Bad Day Lens engine core: pure functions, no DOM.
// Light order: SCREEN → ROOM → EYES → encode. Everything in linear light.

import { MACHADO_2009 } from './machado2009.js';
import { SCREENS, ROOMS, SURFACES, DEVICES, BLUR_K } from './methods.js';

export const SCHEMA_VERSION = 1;

export const DEFAULTS = Object.freeze({
  v: SCHEMA_VERSION,
  device: 'desktop',
  screen: { preset: 'reference', brightness: 1 },
  room: { light: 'asis', lux: 0, surface: 'glossy' },
  eyes: { cvd: 'typical', severity: 0.6, logmar: 0, distanceCm: null, contrast: 1, hazy: false },
  checks: { text200: false, spacing: false, reducedMotion: false, dark: false },
});

// ------------------------------------------------------------ sRGB
export const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const toSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const LUMA = [0.2126, 0.7152, 0.0722]; // Rec. 709 / sRGB

// ------------------------------------------------------------ SCREEN + ROOM
// Returns the per-channel affine map applied in linear light, plus the
// figures the interface shows.
export function screenRoom(s) {
  const scr = SCREENS[s.screen.preset];
  const W = scr.peakNits * s.screen.brightness; // nits at this brightness
  const b = Number.isFinite(scr.contrast) ? 1 / scr.contrast : 0; // black level as a fraction of white
  const rho = SURFACES[s.room.surface].rho;
  const Lamb = (s.room.lux * rho) / Math.PI; // reflected ambient luminance, nits
  // out = (W·(b + (1 − b)·v) + Lamb) / (W + Lamb)  =  slope·v + intercept
  const slope = (W * (1 - b)) / (W + Lamb);
  const intercept = (W * b + Lamb) / (W + Lamb);
  const contrastRatio = W * b + Lamb > 0 ? (W + Lamb) / (W * b + Lamb) : Infinity;
  return { W, b, Lamb, slope, intercept, contrastRatio, gamut: scr.gamut };
}

// Gamut reduction (approximation): pull colours towards their own luminance.
// k = 1 keeps full saturation; coverage is an area, not saturation, so this
// is only a stand-in.
export function gamutMatrix(k) {
  const m = [];
  for (let r = 0; r < 3; r++) {
    m.push([0, 1, 2].map((c) => (1 - k) * LUMA[c] + (r === c ? k : 0)));
  }
  return m;
}

// ------------------------------------------------------------ EYES
export function cvdMatrix(type, severity) {
  const table = MACHADO_2009[type];
  if (!table) return null; // typical, or a dichromat model handled elsewhere
  const x = Math.min(1, Math.max(0, severity)) * 10;
  const i = Math.min(9, Math.floor(x));
  const t = x - i;
  const a = table[i], b = table[i + 1];
  return a.map((row, r) => row.map((v, c) => v + (b[r][c] - v) * t));
}

// Gaussian sigma in the simulated device's CSS px for a given acuity.
export function blurSigmaPx(s) {
  const dev = DEVICES[s.device];
  const dist = s.eyes.distanceCm || dev.distanceCm;
  const marArcmin = 10 ** s.eyes.logmar; // minimum angle of resolution
  const sigmaArcmin = BLUR_K * Math.max(0, marArcmin - 1);
  // CSS px per degree at this distance
  const pxPerDeg = (dist * Math.tan(Math.PI / 180) / 2.54) * dev.cssPpi;
  return (sigmaArcmin / 60) * pxPerDeg;
}

// ------------------------------------------------------------ fast path (SVG)
// Builds an SVG filter that runs the same steps in linear light
// (color-interpolation-filters: linearRGB).
export function svgFilter(s, id = 'bdl') {
  const sr = screenRoom(s);
  const steps = [];
  const mat = (m) => m.map((row) => `${row.map((v) => v.toFixed(6)).join(' ')} 0 0`).join(' ') + ' 0 0 0 1 0';
  if (sr.gamut < 1) steps.push(`<feColorMatrix type="matrix" values="${mat(gamutMatrix(sr.gamut))}"/>`);
  const lin = (sl, ic) => `<feComponentTransfer><feFuncR type="linear" slope="${sl}" intercept="${ic}"/><feFuncG type="linear" slope="${sl}" intercept="${ic}"/><feFuncB type="linear" slope="${sl}" intercept="${ic}"/></feComponentTransfer>`;
  steps.push(lin(sr.slope.toFixed(6), sr.intercept.toFixed(6)));
  const sigma = blurSigmaPx(s) + (s.eyes.hazy ? 1.2 : 0);
  if (sigma > 0.05) steps.push(`<feGaussianBlur stdDeviation="${sigma.toFixed(3)}"/>`);
  const c = s.eyes.contrast * (s.eyes.hazy ? 0.7 : 1);
  if (c < 1) steps.push(lin(c.toFixed(4), ((1 - c) * 0.18).toFixed(4)));
  const cvd = cvdMatrix(s.eyes.cvd, s.eyes.severity);
  if (cvd) steps.push(`<feColorMatrix type="matrix" values="${mat(cvd)}"/>`);
  if (s.eyes.hazy) steps.push(`<feColorMatrix type="matrix" values="${mat([[1, 0, 0], [0, 0.97, 0], [0, 0, 0.82]])}"/>`);
  return `<filter id="${id}" color-interpolation-filters="linearRGB" x="0" y="0" width="100%" height="100%">${steps.join('')}</filter>`;
}

export function isNeutral(s) {
  const sr = screenRoom(s);
  return Math.abs(sr.slope - 1) < 1e-3 && sr.intercept < 1e-3 && !cvdMatrix(s.eyes.cvd, s.eyes.severity) && blurSigmaPx(s) < 0.05 && s.eyes.contrast >= 1 && !s.eyes.hazy && sr.gamut >= 1;
}
