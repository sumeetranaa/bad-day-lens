// Share report: the same design on six bad days, side by side.
// Each tile runs the reference engine (reference.js, the CPU ground truth)
// on real pixels: the sample is rasterised through SVG foreignObject; a
// screenshot is read straight from the image. Nothing leaves the device.

import { DEFAULTS, simulate } from '../engine/core.js';
import { SETTINGS, TRUST, DEVICES, trustFor } from '../engine/methods.js';

export const PAGES_URL = 'https://sumeetranaa.github.io/bad-day-lens/';
// Set to true once the repository is public and GitHub Pages is on, so the
// report never prints a link that doesn't open.
export const PAGES_LIVE = false;
// Close-up crop, in CSS px of the simulated device
export const CLOSE = { w: 600, h: 369 }; // default size and aspect; the sample crop widens to its departure rows

// `keys` name the settings a situation changes, so each tile can show the
// trust label of every model it uses.
export const SITUATIONS = [
  { id: 'typical', name: 'Typical', desc: 'Reference screen, no extra light, typical eyes', keys: [], p: {} },
  { id: 'deuteranomaly', name: 'Deuteranomaly', desc: 'Greens weaker, severity 0.6', keys: ['cvd'], p: { eyes: { cvd: 'deuteranomaly', severity: 0.6 } } },
  { id: 'noon-bus', name: 'Noon sun on a bus', desc: 'Phone at full brightness, daylight by the window (30,000 lux)', keys: ['screen', 'room'], p: { device: 'mobile', screen: { preset: 'phone' }, room: { light: 'daylight', lux: 30000 } } },
  { id: 'tired', name: 'Tired eyes', desc: 'A stand-in (assumed): logMAR 0.5, 70% contrast kept', keys: ['sharpness', 'contrastSens'], p: { eyes: { logmar: 0.5, contrast: 0.7 } } },
  { id: 'dim-evening', name: 'Dim evening', desc: 'Dark room, night light at 3400 K (unadapted colour)', keys: ['screen', 'room'], p: { screen: { brightness: 0.35 }, room: { light: 'dark', lux: 1, kelvin: 3400 } } },
  { id: 'budget', name: 'Budget laptop', desc: 'Budget laptop panel, indoor light 300 lux', keys: ['screen', 'room'], p: { screen: { preset: 'budget' }, room: { light: 'indoor', lux: 300 } } },
  // extra choices for swapping a tile
  { id: 'direct-sun', name: 'Phone in direct sun', desc: 'Phone at full brightness, sun straight on the screen (100,000 lux; a worst case)', keys: ['screen', 'room'], p: { device: 'mobile', screen: { preset: 'phone' }, room: { light: 'sun', lux: 100000 } } },
  { id: 'protanopia', name: 'Protanopia', desc: 'No red cones', keys: ['cvd'], p: { eyes: { cvd: 'protanopia', severity: 1 } } },
  { id: 'tritanopia', name: 'Tritanopia', desc: 'No blue cones', keys: ['cvd'], p: { eyes: { cvd: 'tritanopia', severity: 1 } } },
  { id: 'achromatopsia', name: 'Achromatopsia', desc: 'No colour', keys: ['cvd'], p: { eyes: { cvd: 'achromatopsia', severity: 1 } } },
  { id: 'hazy', name: 'Hazy lens', desc: 'Glare, blur, lower contrast, slight yellowing', keys: ['hazy'], p: { eyes: { hazy: true } } },
  { id: 'overcast-laptop', name: 'Laptop by a window', desc: 'Budget laptop, overcast daylight 2,000 lux', keys: ['screen', 'room'], p: { screen: { preset: 'budget' }, room: { light: 'overcast', lux: 2000 } } },
  { id: 'blurry', name: 'Without glasses', desc: 'Sharpness logMAR 0.7', keys: ['sharpness'], p: { eyes: { logmar: 0.7 } } },
];
// the description, plus the device when the situation switches it
export const descFor = (sit, fixedImage) => (sit.p.device && !fixedImage ? `${sit.desc}, ${DEVICES[sit.p.device].name.toLowerCase()}` : sit.desc);
// what a tile can't show, said on the tile itself
export const caveatFor = (s) => (s.room.lux >= 10000 ? 'Mirror-like reflections of the sun are not modelled.' : '');
export const DEFAULT_TILES = SITUATIONS.slice(0, 6).map((s) => s.id);

const merge = (a, b) => {
  const o = JSON.parse(JSON.stringify(a));
  for (const [k, v] of Object.entries(b)) o[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...o[k], ...v } : v;
  return o;
};

// A situation starts from the neutral defaults, keeps the current device and
// checks (so the report shows the design you are looking at), then applies
// its own changes.
// A screenshot is a fixed image that cannot reflow, so it keeps the current
// device (a desktop screenshot squeezed to phone width would mislead).
export function settingsFor(sit, current, { fixedImage = false } = {}) {
  const s = merge(merge(DEFAULTS, { device: current.device, checks: { ...current.checks, where: false } }), sit.p);
  if (fixedImage) s.device = current.device;
  return s;
}

// ------------------------------------------------------------ rasterising
const blobToDataUrl = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
let cssCache = null;
async function inlineCss(doc) {
  if (cssCache) return cssCache;
  let css = '';
  for (const sheet of doc.styleSheets) for (const rule of sheet.cssRules) css += rule.cssText + '\n';
  const urls = [...new Set([...css.matchAll(/url\("?([^")]+)"?\)/g)].map((m) => m[1]).filter((u) => !u.startsWith('data:')))];
  for (const u of urls) {
    const blob = await (await fetch(new URL(u, doc.baseURI))).blob();
    css = css.split(u).join(await blobToDataUrl(blob));
  }
  return (cssCache = css);
}

async function rasterSample(win, w, h) {
  const doc = win.document;
  await doc.fonts?.ready;
  const css = await inlineCss(doc);
  const html = doc.documentElement.cloneNode(true);
  html.querySelectorAll('script, link[rel="stylesheet"]').forEach((n) => n.remove());
  html.classList.remove('bdl-where');
  const style = doc.createElement('style');
  style.textContent = css;
  html.querySelector('head').appendChild(style);
  html.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  // inside the SVG image, rem resolves against the <svg> root, not this <html>:
  // give both the page's real root size so "text at 200%" scales rem too
  const rootPx = win.getComputedStyle(doc.documentElement).fontSize;
  html.style.fontSize = rootPx;
  const body = new XMLSerializer().serializeToString(html);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" style="font-size:${rootPx}"><foreignObject x="0" y="0" width="${w}" height="${h}">${body}</foreignObject></svg>`;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  return toPixels(img, w, h, w);
}

// draws `src` at width `drawW` (CSS px of the simulated device), top-aligned
function toPixels(src, w, h, drawW) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height;
  g.drawImage(src, 0, 0, drawW, (sh * drawW) / sw);
  return g.getImageData(0, 0, w, h); // throws if the canvas is tainted
}

// One source per device size, cached per report.
export async function sourcePixels(ctx, device) {
  const key = device;
  if (ctx.cache[key]) return ctx.cache[key];
  const dev = DEVICES[device];
  let px;
  if (ctx.shot) px = toPixels(ctx.shot, dev.w, dev.h, dev.w);
  else {
    // lay the sample out at this device's width in a hidden frame
    const frame = await ctx.frameFor(dev.w, dev.h);
    px = await rasterSample(frame.contentWindow, dev.w, dev.h);
    // close-up: the departures list, where the planted status chips are
    const r = frame.contentDocument.querySelector('.rows')?.getBoundingClientRect();
    // the same rows on every device, at the same scale, starting just below the button above them
    // (only when the rows start on the first screen: text at 200% can push them below it)
    if (r && r.top >= 0 && r.top + 80 <= dev.h) {
      // whole rows only: end the crop on the last row boundary that fits
      const w = Math.min(dev.w, r.width + 16), maxH = 420;
      const ends = [...frame.contentDocument.querySelectorAll('.rows li')].map((li) => li.getBoundingClientRect().bottom - r.top + 4).filter((b) => b <= maxH && r.top - 2 + b <= dev.h);
      px.focus = { x: r.left - 8, y: r.top - 2, w, h: Math.round(ends.length ? Math.max(...ends) : Math.min(maxH, dev.h - r.top)) };
    } else {
      // the rows start below the first screen: show the top of the page from the heading's left edge
      const hd = frame.contentDocument.querySelector('h1')?.getBoundingClientRect();
      if (hd) { const w = Math.min(dev.w, CLOSE.w); px.focus = { x: Math.max(0, hd.left - 16), y: Math.max(0, hd.top - 40), w, h: Math.min(CLOSE.h, dev.h) }; }
    }
  }
  if (!px.focus) { const w = Math.min(dev.w, CLOSE.w); px.focus = { x: (dev.w - w) / 2, y: Math.min(dev.h - CLOSE.h, 120), w, h: CLOSE.h }; }
  return (ctx.cache[key] = px);
}

export async function renderTile(ctx, sit, current) {
  const s = settingsFor(sit, current, { fixedImage: !!ctx.shot });
  const src = await sourcePixels(ctx, s.device);
  const out = simulate(src.data, src.width, src.height, s, 1);
  let img = new ImageData(out instanceof Uint8ClampedArray ? out : new Uint8ClampedArray(out), src.width, src.height);
  if (ctx.close) img = crop(img, src.focus, src.focus.w, src.focus.h);
  return { img, settings: s };
}

function crop(img, at, w, h) {
  w = Math.max(1, Math.round(Math.min(w, img.width))); h = Math.max(1, Math.round(Math.min(h, img.height)));
  const x0 = Math.round(Math.max(0, Math.min(img.width - w, at.x))), y0 = Math.round(Math.max(0, Math.min(img.height - h, at.y)));
  const out = new ImageData(w, h);
  for (let y = 0; y < h; y++) out.data.set(img.data.subarray(((y0 + y) * img.width + x0) * 4, ((y0 + y) * img.width + x0 + w) * 4), y * w * 4);
  return out;
}

// trust labels for every model a tile uses (plus "Checks only" if any check is on)
export function trustOf(sit, checksOn = false, current = null) {
  const s = current ? settingsFor(sit, current) : sit.p;
  const set = new Set(sit.keys.map((k) => trustFor(k, s)));
  if (checksOn) set.add('checks');
  return [...set].map((t) => TRUST[t]);
}

// ------------------------------------------------------------ composite PNG
// 3 × 2 grid at 2× density, labels drawn with the app's own font.
export function composite(tiles, { source, close = false, checks = [] }) {
  // close-ups share one scale so every tile shows the same size of text
  const common = close ? Math.min(...tiles.map((t) => Math.min((440 - 24) / t.img.width, (280 - 24) / t.img.height))) : null;
  const D = 2, TW = 440, TH = 280, GAP = 20, M = 32, LABEL = 96, HEAD = 76;
  const cols = 3, rows = Math.ceil(tiles.length / cols);
  const W = M * 2 + cols * TW + (cols - 1) * GAP;
  const font = (wgt, px) => `${wgt} ${px}px "Inter Tight", system-ui, sans-serif`;
  // the footer wraps to the page width; measure it before sizing the canvas
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = font(450, 12);
  const footText = [
    `To recreate: Share report → ${close ? 'Close-up' : 'Whole screen'} → ${tiles.map((t) => `${t.sit.name} (${DEVICES[t.device].name.toLowerCase()})`).join(', ')}. Checks on: ${checks.length ? checks.join(', ') : 'none'}.`,
    `Approximations, not a diagnostic or medical tool. ${PAGES_LIVE ? `Models and sources: ${PAGES_URL}` : 'Models and sources are listed in METHODS.md in the Bad Day Lens repository.'}`,
  ].flatMap((t) => wrap(measure, t, W - 2 * M));
  const FOOT = 24 + footText.length * 18;
  const H = HEAD + rows * (TH + LABEL) + (rows - 1) * GAP + FOOT + M;
  const c = document.createElement('canvas');
  c.width = W * D; c.height = H * D;
  const g = c.getContext('2d');
  g.scale(D, D);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#111'; g.font = font(650, 20); g.textBaseline = 'alphabetic';
  g.fillText('Bad Day Lens', M, M + 18);
  g.fillStyle = '#55544F'; g.font = font(450, 14);
  const good = tiles.filter((t) => t.sit.id === 'typical').length, bad = tiles.length - good;
  g.fillText(`${source}${close ? ', close up,' : ''} on ${good ? `a good day and ${bad} bad ${bad === 1 ? 'one' : 'ones'}` : `${bad} bad days`}`, M, M + 40);
  tiles.forEach((t, i) => {
    const x = M + (i % cols) * (TW + GAP), y = HEAD + Math.floor(i / cols) * (TH + LABEL + GAP);
    g.fillStyle = '#F3F3F1';
    roundRect(g, x, y, TW, TH, 12); g.fill();
    const iw = t.img.width, ih = t.img.height, k = common ?? Math.min((TW - 24) / iw, (TH - 24) / ih);
    const dw = iw * k, dh = ih * k;
    const tmp = document.createElement('canvas'); tmp.width = iw; tmp.height = ih; tmp.getContext('2d').putImageData(t.img, 0, 0);
    g.save(); g.imageSmoothingQuality = 'high';
    g.shadowColor = 'rgba(0,0,0,.12)'; g.shadowBlur = 8; g.shadowOffsetY = 2;
    g.save(); roundRect(g, x + 12, y + 12, TW - 24, TH - 24, 4); g.clip();
    g.drawImage(tmp, x + (TW - dw) / 2, y + Math.max(12, (TH - dh) / 2), dw, dh);
    g.restore();
    g.restore();
    g.fillStyle = '#111'; g.font = font(620, 15);
    g.fillText(t.sit.name, x, y + TH + 22);
    g.fillStyle = '#55544F'; g.font = font(450, 12.5);
    // description and caveat wrap to the tile's width (two lines for the description at most)
    const descLines = wrap(g, `${t.sit.desc} · ${DEVICES[t.device].name.toLowerCase()}`, TW).slice(0, 2);
    descLines.forEach((l, j) => g.fillText(l, x, y + TH + 41 + j * 17));
    if (t.caveat) { g.fillStyle = '#6B6A65'; g.font = font(450, 12); wrap(g, t.caveat, TW).slice(0, 4 - descLines.length).forEach((l, j) => g.fillText(l, x, y + TH + 41 + (descLines.length + j) * 17)); }
    // trust labels, right-aligned on the title line (a good day simulates nothing, and says so)
    let tx = x + TW;
    if (!t.trust.length) { g.font = font(500, 11.5); g.fillStyle = '#6B6A65'; g.textAlign = 'right'; g.fillText('No simulation', tx, y + TH + 22); g.textAlign = 'left'; }
    for (const tr of [...t.trust].reverse()) {
      g.font = font(540, 11.5);
      const tw = g.measureText(tr.label).width + 26;
      tx -= tw;
      g.strokeStyle = '#D9D8D3'; g.lineWidth = 1; roundRect(g, tx, y + TH + 8, tw, 20, 10); g.stroke();
      trustIcon(g, tr.shape, tx + 11, y + TH + 18);
      g.fillStyle = '#33322E'; g.fillText(tr.label, tx + 19, y + TH + 22);
      tx -= 6;
    }
  });
  g.fillStyle = '#6B6A65'; g.font = font(450, 12);
  footText.forEach((l, j) => g.fillText(l, M, H - M - FOOT + 36 + j * 18));
  return c;
}

// split text into lines no wider than maxW (words are never cut)
function wrap(g, text, maxW) {
  const lines = []; let line = '';
  for (const w of text.split(' ')) {
    const tryLine = line ? `${line} ${w}` : w;
    if (line && g.measureText(tryLine).width > maxW) { lines.push(line); line = w; } else line = tryLine;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function trustIcon(g, shape, cx, cy) {
  g.fillStyle = g.strokeStyle = '#33322E'; g.lineWidth = 1.2;
  if (shape === 'circle') { g.beginPath(); g.arc(cx, cy, 4, 0, Math.PI * 2); g.fill(); }
  else if (shape === 'half') { g.beginPath(); g.arc(cx, cy, 3.8, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(cx, cy, 3.8, -Math.PI / 2, Math.PI / 2); g.closePath(); g.fill(); }
  else { g.strokeRect(cx - 3.6, cy - 3.6, 7.2, 7.2); }
}
