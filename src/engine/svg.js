// Fast path: the same plan as an SVG filter. Runs on the GPU in the browser,
// works for the live sample (same-origin iframe) and for screenshots (<img>).
// color-interpolation-filters="linearRGB" makes every primitive work in
// linear light, like the reference engine.

import { buildPlan } from './plan.js';

const f = (v) => (Math.abs(v) < 1e-9 ? '0' : Number(v.toFixed(6)).toString());
const mat = (m, alphaRow = '0 0 0 1 0') => `${m.map((r) => `${f(r[0])} ${f(r[1])} ${f(r[2])} 0 0`).join(' ')} ${alphaRow}`;
const opaque = (inn, result) => `<feComponentTransfer in="${inn}" result="${result}"><feFuncA type="table" tableValues="1 1"/></feComponentTransfer>`;

export function svgFilter(settings, id = 'bdl') {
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
    } else if (op.op === 'blur') {
      const b = next(), r = next();
      p.push(`<feGaussianBlur in="${cur}" stdDeviation="${f(op.sigma)}" result="${b}"/>`, opaque(b, r)); cur = r;
    } else if (op.op === 'glare') {
      const b = next(), o = next(), r = next();
      p.push(`<feGaussianBlur in="${cur}" stdDeviation="${f(op.sigma)}" result="${b}"/>`, opaque(b, o),
        `<feComposite in="${cur}" in2="${o}" operator="arithmetic" k1="0" k2="${f(1 - op.g)}" k3="${f(op.g)}" k4="0" result="${r}"/>`); cur = r;
    } else if (op.op === 'localContrast') {
      const g = next(), b = next(), o = next(), mix = next(), r = next();
      const pow = (e) => ['R', 'G', 'B'].map((c) => `<feFunc${c} type="gamma" amplitude="1" exponent="${f(e)}" offset="0"/>`).join('');
      p.push(`<feComponentTransfer in="${cur}" result="${g}">${pow(1 / op.gamma)}</feComponentTransfer>`,
        `<feGaussianBlur in="${g}" stdDeviation="${f(op.sigma)}" result="${b}"/>`, opaque(b, o),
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
