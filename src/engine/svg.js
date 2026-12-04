// Fast path: the same plan as an SVG filter. Runs on the GPU in the browser,
// works for the live sample (same-origin iframe) and for screenshots (<img>).
// color-interpolation-filters="linearRGB" makes every primitive work in
// linear light, like the reference engine.

import { buildPlan } from './plan.js';

const f = (v) => (Math.abs(v) < 1e-9 ? '0' : Number(v.toFixed(6)).toString());
const mat = (m, alphaRow = '0 0 0 1 0') => `${m.map((r) => `${f(r[0])} ${f(r[1])} ${f(r[2])} 0 0`).join(' ')} ${alphaRow}`;
const opaque = (inn, result) => `<feComponentTransfer in="${inn}" result="${result}"><feFuncA type="table" tableValues="1 1"/></feComponentTransfer>`;

// Browsers approximate feGaussianBlur with three box blurs of whole-pixel
// width d = floor(σ·3·√(2π)/4 + 0.5) once σ ≥ 2 (SVG 1.1 §15.17), which can
// be 10–15% off for small d. To hit the exact variance, the blur is split
// into chained parts whose variances add up to σ²: box triples of odd width
// d (variance (d² − 1) / 4 each) chosen greedily, plus a small remainder
// below σ = 2 that browsers render as a true Gaussian. Widths are chosen in
// DEVICE pixels (the preview is scaled), then converted back to user units.
const BOX_K = (3 * Math.sqrt(2 * Math.PI)) / 4;
export function blurParts(sigmaUser, pxScale = 1) {
  const target = (sigmaUser * pxScale) ** 2; // variance in device px²
  const parts = [];
  let R = target;
  while (R >= 6) { // a box triple with d ≥ 5 has variance ≥ 6
    let d = Math.floor(Math.sqrt(4 * R + 1));
    if (d % 2 === 0) d -= 1;
    if (d < 5) break;
    parts.push(d / BOX_K / pxScale); // user-unit stdDeviation that yields width d
    R -= (d * d - 1) / 4;
  }
  // remainder: true Gaussians below σ = 2 (two halves if it would reach 2)
  if (R >= 4) { const h = Math.sqrt(R / 2) / pxScale; parts.push(h, h); } else if (R > 0.0025) parts.push(Math.sqrt(R) / pxScale);
  return parts;
}
// Small blurs: an explicit Gaussian kernel in two separable passes
// (feConvolveMatrix runs exactly the arithmetic given, in device pixels).
function convolveChain(inn, sigmaDev, next) {
  const r = Math.max(1, Math.ceil(sigmaDev * 3));
  const k = []; let sum = 0;
  for (let i = -r; i <= r; i++) { const v = Math.exp(-(i * i) / (2 * sigmaDev * sigmaDev)); k.push(v); sum += v; }
  const km = k.map((v) => f(v / sum)).join(' ');
  const a = next(), b = next();
  return { prims: [
    `<feConvolveMatrix in="${inn}" order="${2 * r + 1} 1" kernelMatrix="${km}" targetX="${r}" targetY="0" divisor="1" edgeMode="none" preserveAlpha="false" result="${a}"/>`,
    `<feConvolveMatrix in="${a}" order="1 ${2 * r + 1}" kernelMatrix="${km}" targetX="0" targetY="${r}" divisor="1" edgeMode="none" preserveAlpha="false" result="${b}"/>`,
  ], result: b };
}
function blurChain(inn, sigma, pxScale, next) {
  if (sigma * pxScale < 2.5) return convolveChain(inn, sigma * pxScale, next);
  let cur = inn; const out = [];
  for (const sd of blurParts(sigma, pxScale)) { const r = next(); out.push(`<feGaussianBlur in="${cur}" stdDeviation="${f(sd)}" result="${r}"/>`); cur = r; }
  return { prims: out, result: cur };
}

export function svgFilter(settings, id = 'bdl', { pxScale = 1 } = {}) {
  const { ops } = buildPlan(settings);
  const p = [];
  let cur = 'SourceGraphic';
  let k = 0;
  const next = () => `r${k++}`;
  for (const op of ops) {
    if (op.op === 'matrix') {
      const r = next(); p.push(`<feColorMatrix in="${cur}" type="matrix" values="${mat(op.m)}" result="${r}"/>`); cur = r;
    } else if (op.op === 'affine') {
      const r = next(); const fn = (c) => `<feFunc${c} type="linear" slope="${f(op.slope)}" intercept="${f(op.intercept)}"/>`;
      p.push(`<feComponentTransfer in="${cur}" result="${r}">${fn('R')}${fn('G')}${fn('B')}</feComponentTransfer>`); cur = r;
    } else if (op.op === 'gain') {
      const r = next(); const fn = (c) => `<feFunc${c} type="linear" slope="${f(op.g)}" intercept="0"/>`;
      p.push(`<feComponentTransfer in="${cur}" result="${r}">${fn('R')}${fn('G')}${fn('B')}</feComponentTransfer>`); cur = r;
    } else if (op.op === 'blur') {
      const bc = blurChain(cur, op.sigma, pxScale, next), r = next();
      p.push(...bc.prims, opaque(bc.result, r)); cur = r;
    } else if (op.op === 'glare') {
      const bc = blurChain(cur, op.sigma, pxScale, next), o = next(), r = next();
      p.push(...bc.prims, opaque(bc.result, o),
        `<feComposite in="${cur}" in2="${o}" operator="arithmetic" k1="0" k2="${f(1 - op.g)}" k3="${f(op.g)}" k4="0" result="${r}"/>`); cur = r;
    } else if (op.op === 'localContrast') {
      const g = next(), o = next(), mix = next(), r = next();
      const pow = (e) => ['R', 'G', 'B'].map((c) => `<feFunc${c} type="gamma" amplitude="1" exponent="${f(e)}" offset="0"/>`).join('');
      p.push(`<feComponentTransfer in="${cur}" result="${g}">${pow(1 / op.gamma)}</feComponentTransfer>`,
        ...(() => { const bc = blurChain(g, op.sigma, pxScale, next); return [...bc.prims, opaque(bc.result, o)]; })(),
        `<feComposite in="${g}" in2="${o}" operator="arithmetic" k1="0" k2="${f(op.c)}" k3="${f(1 - op.c)}" k4="0" result="${mix}"/>`,
        `<feComponentTransfer in="${mix}" result="${r}">${pow(op.gamma)}</feComponentTransfer>`); cur = r;
    } else if (op.op === 'brettel') {
      // Two projections, chosen per pixel by the side of the separating plane.
      const a = next(), bb = next(), m = next(), ai = next(), bo = next(), r = next();
      const K = 1e4; // alpha = step(n·rgb) via a steep clamp
      p.push(`<feColorMatrix in="${cur}" type="matrix" values="${mat(op.T1)}" result="${a}"/>`,
        `<feColorMatrix in="${cur}" type="matrix" values="${mat(op.T2)}" result="${bb}"/>`,
        `<feColorMatrix in="${cur}" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 ${f(K * op.n[0])} ${f(K * op.n[1])} ${f(K * op.n[2])} 0 0.5" result="${m}"/>`,
        `<feComposite in="${a}" in2="${m}" operator="in" result="${ai}"/>`,
        `<feComposite in="${bb}" in2="${m}" operator="out" result="${bo}"/>`,
        `<feComposite in="${ai}" in2="${bo}" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="${r}"/>`); cur = r;
    }
  }
  if (!p.length) p.push('<feOffset dx="0" dy="0"/>');
  return `<filter id="${id}" color-interpolation-filters="linearRGB" x="0" y="0" width="100%" height="100%" filterUnits="objectBoundingBox" primitiveUnits="userSpaceOnUse">${p.join('')}</filter>`;
}
