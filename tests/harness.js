// Browser harness for the accuracy tests. Draws a test chart, shows it
// through the SVG fast path, and computes the reference result in-page.
import { DEFAULTS, svgFilter, simulate, buildPlan, blurSigmaPx } from '../src/engine/core.js';

const W = 480, H = 300;
function chart() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  // colour patches: a 12 × 4 grid over hue, plus darker and paler rows
  for (let i = 0; i < 12; i++) for (let r = 0; r < 4; r++) {
    const l = [55, 35, 75, 50][r], s = [80, 70, 45, 100][r];
    x.fillStyle = `hsl(${i * 30} ${s}% ${l}%)`; x.fillRect(i * 40, r * 30, 40, 30);
  }
  // grey ramp and hue ramp
  for (let i = 0; i < W; i++) { const v = Math.round((i / (W - 1)) * 255); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, 120, 1, 30); x.fillStyle = `hsl(${(i / W) * 360} 90% 50%)`; x.fillRect(i, 150, 1, 30); }
  // thin text and fine lines
  x.fillStyle = '#222'; x.font = '10px sans-serif'; x.fillText('Next tram 3 min · Platform A · Updated 2 min ago', 8, 198);
  x.font = '600 14px sans-serif'; x.fillStyle = '#C8513F'; x.fillText('Delayed', 8, 220); x.fillStyle = '#3E9B57'; x.fillText('On time', 80, 220);
  for (let i = 0; i < 30; i++) { x.fillStyle = i % 2 ? '#000' : '#fff'; x.fillRect(200 + i * 3, 205, 3, 30); }
  // hard edges
  x.fillStyle = '#000'; x.fillRect(0, 240, W / 2, 60); x.fillStyle = '#0F6E63'; x.fillRect(W / 2, 240, W / 4, 60); x.fillStyle = '#F2B705'; x.fillRect((3 * W) / 4, 240, W / 4, 60);
  return c;
}

const base = chart();
const rgba = base.getContext('2d').getImageData(0, 0, W, H).data;
const img = document.getElementById('chart');
img.src = base.toDataURL('image/png');
img.width = W; img.height = H;

window.harness = {
  ready: new Promise((r) => (img.onload = r)),
  size: { W, H },
  // apply settings to the fast path; return the reference result as a PNG data URL
  apply(partial, { reference = true } = {}) {
    const s = Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), JSON.parse(JSON.stringify(partial)));
    document.getElementById('defs').innerHTML = svgFilter(s, 'f');
    img.style.filter = 'url(#f)';
    const labels = buildPlan(s).ops.map((o) => o.label);
    if (!reference) return { labels };
    const out = simulate(rgba, W, H, s, 1);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(out), W, H), 0, 0);
    return { labels, ref: c.toDataURL('image/png'), sigma: blurSigmaPx(s) };
  },
  plain() { img.style.filter = 'none'; },
  original: () => base.toDataURL('image/png'),
  // a step edge for blur calibration
  stepEdge() {
    const c = document.createElement('canvas'); c.width = 240; c.height = 40;
    const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 120, 40); x.fillStyle = '#fff'; x.fillRect(120, 0, 120, 40);
    img.src = c.toDataURL('image/png'); img.width = 240; img.height = 40;
    return new Promise((r) => (img.onload = () => r(Array.from(c.getContext('2d').getImageData(0, 0, 240, 40).data))));
  },
  simulateRaw: (rgbaArr, w, h, partial) => Array.from(simulate(new Uint8ClampedArray(rgbaArr), w, h, Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), partial), 1)),
};
