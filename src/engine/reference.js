// Reference engine: the ground truth. Plain JavaScript, float precision,
// no DOM. Slow on purpose: easy to read and to check.
//
// Input/output: RGBA bytes (Uint8ClampedArray, sRGB). `scale` converts the
// plan's sizes (simulated device CSS px) to image pixels.

import { buildPlan } from './plan.js';

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const DECODE = new Float64Array(256).map((_, i) => toLinear(i / 255));

// Separable Gaussian blur of one float channel. At the image edges only
// the in-bounds samples are used and the weights are renormalised (this is
// what an SVG filter does once transparent padding is un-premultiplied).
function blurChannel(src, w, h, sigma) {
  if (sigma < 0.05) return src.slice();
  const r = Math.ceil(sigma * 3);
  const k = new Float64Array(2 * r + 1);
  for (let i = -r; i <= r; i++) k[i + r] = Math.exp(-(i * i) / (2 * sigma * sigma));
  const tmp = new Float64Array(w * h), out = new Float64Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0, ws = 0;
      for (let i = -r; i <= r; i++) { const xx = x + i; if (xx < 0 || xx >= w) continue; s += src[y * w + xx] * k[i + r]; ws += k[i + r]; }
      tmp[y * w + x] = s / ws;
    }
  }
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      let s = 0, ws = 0;
      for (let i = -r; i <= r; i++) { const yy = y + i; if (yy < 0 || yy >= h) continue; s += tmp[yy * w + x] * k[i + r]; ws += k[i + r]; }
      out[y * w + x] = s / ws;
    }
  }
  return out;
}

export function runPlan(rgba, w, h, plan, scale = 1) {
  const n = w * h;
  let ch = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) ch[c][i] = DECODE[rgba[i * 4 + c]];

  const matrix = (m) => {
    const out = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
    for (let i = 0; i < n; i++) {
      const r = ch[0][i], g = ch[1][i], b = ch[2][i];
      for (let c = 0; c < 3; c++) out[c][i] = clamp(m[c][0] * r + m[c][1] * g + m[c][2] * b);
    }
    ch = out;
  };

  for (const op of plan.ops) {
    if (op.op === 'matrix') matrix(op.m);
    else if (op.op === 'affine') ch = ch.map((a) => a.map((v) => clamp(op.slope * v + op.intercept)));
    else if (op.op === 'gain') ch = ch.map((a) => a.map((v) => clamp(op.g * v)));
    else if (op.op === 'blur') ch = ch.map((a) => blurChannel(a, w, h, op.sigma * scale).map(clamp));
    else if (op.op === 'glare') {
      const wide = ch.map((a) => blurChannel(a, w, h, op.sigma * scale));
      ch = ch.map((a, c) => a.map((v, i) => clamp((1 - op.g) * v + op.g * wide[c][i])));
    } else if (op.op === 'localContrast') {
      const p = ch.map((a) => a.map((v) => clamp(v ** (1 / op.gamma))));
      const m = p.map((a) => blurChannel(a, w, h, op.sigma * scale));
      ch = p.map((a, c) => a.map((v, i) => clamp(clamp(op.c * v + (1 - op.c) * m[c][i]) ** op.gamma)));
    } else if (op.op === 'brettel') {
      const out = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
      for (let i = 0; i < n; i++) {
        const r = ch[0][i], g = ch[1][i], b = ch[2][i];
        const T = op.n[0] * r + op.n[1] * g + op.n[2] * b < 0 ? op.T2 : op.T1;
        for (let c = 0; c < 3; c++) out[c][i] = clamp(T[c][0] * r + T[c][1] * g + T[c][2] * b);
      }
      ch = out;
    }
  }
  const out = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.round(toSrgb(ch[c][i]) * 255);
    out[i * 4 + 3] = rgba[i * 4 + 3];
  }
  return out;
}

// Convenience: settings in, pixels out.
export function simulate(rgba, w, h, settings, scale = 1) {
  return runPlan(rgba, w, h, buildPlan(settings), scale);
}

// Colour-only pipeline for one colour (used by click-to-check): sRGB [0..255]
// in, sRGB [0..1] out. Spatial operations (blur, glare, local contrast) are
// skipped, as the interface says, and so is the preview-only display
// brightness step (the eye adapts to a dim screen).
export function simulateColour(rgb255, settings) {
  const plan = buildPlan(settings);
  let v = rgb255.map((c) => DECODE[Math.round(c)]);
  for (const op of plan.ops) {
    if (op.op === 'matrix') v = op.m.map((row) => clamp(row[0] * v[0] + row[1] * v[1] + row[2] * v[2]));
    else if (op.op === 'affine') v = v.map((x) => clamp(op.slope * x + op.intercept));
    else if (op.op === 'brettel') { const T = op.n[0] * v[0] + op.n[1] * v[1] + op.n[2] * v[2] < 0 ? op.T2 : op.T1; v = T.map((row) => clamp(row[0] * v[0] + row[1] * v[1] + row[2] * v[2])); }
  }
  return v.map(toSrgb);
}
