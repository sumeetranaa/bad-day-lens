// Colour maths for the accuracy tests: the engine's own sRGB → CIELAB and CIEDE2000
// (verified against colour-science in tests/ciede2000-check.mjs).
import { srgb8ToLab, ciede2000 } from '../src/engine/colour.js';
export { srgb8ToLab, ciede2000 };
// Mean and 99th percentile ΔE2000 between two RGBA byte arrays.
export function compare(a, b, mask) {
  const d = [];
  for (let i = 0; i < a.length; i += 4) {
    if (mask && !mask[i / 4]) continue;
    d.push(ciede2000(srgb8ToLab(a[i], a[i + 1], a[i + 2]), srgb8ToLab(b[i], b[i + 1], b[i + 2])));
  }
  d.sort((x, y) => x - y);
  const mean = d.reduce((s, v) => s + v, 0) / d.length;
  return { mean, p99: d[Math.floor(d.length * 0.99)], max: d[d.length - 1], n: d.length };
}
