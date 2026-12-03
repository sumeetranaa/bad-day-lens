// Report: one clean page. The design on a good day, then a checklist of every
// kind of setting the tool models, each rated Good, Poor or Bad with a
// one-line comment (audit.js). Drawn on a canvas on your device; nothing
// is sent anywhere.

import { DEVICES } from '../engine/methods.js';
import { RULES } from './audit.js';

export const PAGES_URL = 'https://sumeetranaa.github.io/bad-day-lens/';
// true once GitHub Pages is on, so the report never prints a link that doesn't open
export const PAGES_LIVE = true;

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

export async function rasterSample(win, w, h) {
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
export function toPixels(src, w, h, drawW) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height;
  g.drawImage(src, 0, 0, drawW, (sh * drawW) / sw);
  return g.getImageData(0, 0, w, h); // throws if the canvas is tainted
}

// ------------------------------------------------------------ drawing the report
const INK = '#111110', INK2 = '#5F5E5A', INK3 = '#6B6A65', LINE = '#E8E7E3';
export const RATING = {
  good: { label: 'Good', fg: '#1E6B43', bg: '#E5F2EA' },
  poor: { label: 'Poor', fg: '#7A5300', bg: '#FAEFD6' },
  bad: { label: 'Bad', fg: '#9B2B1E', bg: '#FAE2DE' },
  na: { label: 'N/A', fg: '#6B6A65', bg: '#F0F0EE' },
};
const font = (wgt, px) => `${wgt} ${px}px "Inter Tight", system-ui, sans-serif`;

// split text into lines no wider than maxW (words are never cut)
export function wrap(g, text, maxW) {
  const lines = []; let line = '';
  for (const w of String(text).split(' ')) {
    const t = line ? `${line} ${w}` : w;
    if (line && g.measureText(t).width > maxW) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}
function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function icon(g, kind, cx, cy, colour) {
  g.save(); g.strokeStyle = g.fillStyle = colour; g.lineWidth = 1.7; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  if (kind === 'good') { g.moveTo(cx - 3.6, cy + 0.2); g.lineTo(cx - 1, cy + 2.8); g.lineTo(cx + 3.8, cy - 2.6); g.stroke(); }
  else if (kind === 'poor') { g.moveTo(cx, cy - 3.6); g.lineTo(cx, cy + 0.8); g.stroke(); g.beginPath(); g.arc(cx, cy + 3.3, 1, 0, 7); g.fill(); }
  else if (kind === 'bad') { g.moveTo(cx - 3, cy - 3); g.lineTo(cx + 3, cy + 3); g.moveTo(cx + 3, cy - 3); g.lineTo(cx - 3, cy + 3); g.stroke(); }
  else { g.moveTo(cx - 3, cy); g.lineTo(cx + 3, cy); g.stroke(); }
  g.restore();
}
export function pill(g, kind, x, y, w = 76) {
  const r = RATING[kind];
  g.fillStyle = r.bg; roundRect(g, x, y, w, 24, 12); g.fill();
  icon(g, kind, x + 15, y + 12, r.fg);
  g.fillStyle = r.fg; g.font = font(620, 12.5); g.textBaseline = 'middle'; g.fillText(r.label, x + 27, y + 12.5); g.textBaseline = 'alphabetic';
}

// `rows` from audit(); `thumb` an ImageData (or image) of the design on a good day
export function drawReport({ rows, source, device, distanceCm, thumb, checksNote }) {
  const D = 2, W = 960, M = 48, C1 = 280, C2 = 92, GAP = 20;
  const x2 = M + C1 + GAP, x3 = x2 + C2 + GAP, C3 = W - M - x3;
  const meas = document.createElement('canvas').getContext('2d');
  // lay out every row first, so the canvas can be sized exactly
  const groups = [...new Set(rows.map((r) => r.group))];
  const laid = rows.map((r) => {
    meas.font = font(450, 12.5); const what = wrap(meas, r.what, C1).slice(0, 2);
    meas.font = font(450, 13.5); const comment = wrap(meas, r.comment, C3);
    const h = Math.max(22 + what.length * 17 + (r.trust.length ? 17 : 0), 6 + comment.length * 20, 30) + 28;
    return { r, what, comment, h };
  });
  meas.font = font(450, 12);
  const foot = [
    `How it is rated. Text: the WCAG 2 contrast of every text colour, after the screen, room and eye models (colour and light only; blur is rated separately). Good: no text falls below WCAG AA that met it on a good day; Poor: up to ${RULES.failBad * 100}%; Bad: more.`,
    `Colours: pairs that clearly differ on a good day (CIEDE2000 ≥ ${RULES.distinctAtStart}). Good: still ≥ ${RULES.colourGood} apart; Poor: ${RULES.colourPoor}–${RULES.colourGood}; Bad: under ${RULES.colourPoor}. Sharpness: the smallest text's cap height against the acuity limit (5 × MAR). Good: 2× or more; Poor: 1–2×; Bad: under 1×. These thresholds are the author's.`,
    `Every condition starts from a good day on a ${DEVICES[device].name.toLowerCase()} screen at ${distanceCm} cm.${checksNote ? ' ' + checksNote : ''} Approximations, not a diagnostic or medical tool.${PAGES_LIVE ? ' Models and sources: ' + PAGES_URL : ''}`,
  ].map((t) => wrap(meas, t, W - 2 * M));
  const HEAD = 236, GROUP = 44, FOOT = 40 + foot.flat().length * 17 + foot.length * 8;
  const H = M + HEAD + groups.length * GROUP + laid.reduce((s, l) => s + l.h, 0) + FOOT + M;

  const c = document.createElement('canvas'); c.width = W * D; c.height = H * D;
  const g = c.getContext('2d'); g.scale(D, D);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);

  // header
  g.fillStyle = INK3; g.font = font(650, 11); g.letterSpacing = '1.4px'; g.fillText('BAD DAY LENS · REPORT', M, M + 10); g.letterSpacing = '0px';
  g.fillStyle = INK; g.font = font(650, 28); g.fillText('How this design holds up', M, M + 52);
  g.fillStyle = INK2; g.font = font(450, 14);
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  g.fillText(`${source} · ${DEVICES[device].name}, ${distanceCm} cm · ${date}`, M, M + 80);
  // summary
  const count = (k) => rows.filter((r) => r.rating === k).length;
  let sx = M; const sy = M + 104;
  for (const k of ['good', 'poor', 'bad']) {
    pill(g, k, sx, sy, 76);
    g.fillStyle = INK; g.font = font(650, 20); g.fillText(String(count(k)), sx + 86, sy + 19);
    sx += 86 + g.measureText(String(count(k))).width + 28;
  }
  g.fillStyle = INK3; g.font = font(450, 12.5);
  wrap(g, `${rows.filter((r) => r.rating !== 'na').length} conditions checked. Each starts from a good day and changes one kind of setting.`, 430).forEach((l, i) => g.fillText(l, M, sy + 56 + i * 17));
  // thumbnail of the design on a good day
  if (thumb) {
    const tw = 300, th = 188, tx = W - M - tw, ty = M;
    g.fillStyle = '#F3F3F1'; roundRect(g, tx, ty, tw, th, 12); g.fill();
    const tmp = document.createElement('canvas');
    if (thumb instanceof ImageData) { tmp.width = thumb.width; tmp.height = thumb.height; tmp.getContext('2d').putImageData(thumb, 0, 0); }
    const src = thumb instanceof ImageData ? tmp : thumb;
    const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height;
    const k = Math.min((tw - 24) / sw, (th - 24) / sh), dw = sw * k, dh = sh * k;
    g.save(); g.shadowColor = 'rgba(0,0,0,.14)'; g.shadowBlur = 10; g.shadowOffsetY = 2;
    g.fillStyle = '#fff'; g.fillRect(tx + (tw - dw) / 2, ty + (th - dh) / 2, dw, dh); g.restore();
    g.imageSmoothingQuality = 'high'; g.drawImage(src, tx + (tw - dw) / 2, ty + (th - dh) / 2, dw, dh);
    g.fillStyle = INK3; g.font = font(450, 11.5); g.fillText('On a good day', tx, ty + th + 18);
  }
  // checklist
  let y = M + HEAD;
  const breaks = []; // safe page-break lines for the PDF (CSS px)
  g.fillStyle = LINE; g.fillRect(M, y - 20, W - 2 * M, 1);
  for (const grp of groups) {
    breaks.push(y);
    y += 14;
    g.fillStyle = INK3; g.font = font(650, 11); g.letterSpacing = '1.4px'; g.fillText(grp.toUpperCase(), M, y + 12); g.letterSpacing = '0px';
    y += GROUP - 14;
    for (const l of laid.filter((x) => x.r.group === grp)) {
      const top = y + 14;
      g.fillStyle = INK; g.font = font(620, 15); g.fillText(l.r.name, M, top + 14);
      g.fillStyle = INK2; g.font = font(450, 12.5); l.what.forEach((t, i) => g.fillText(t, M, top + 33 + i * 17));
      if (l.r.trust.length) { g.fillStyle = INK3; g.font = font(450, 11.5); g.fillText(l.r.trust.map((t) => t.label).join(' · '), M, top + 33 + l.what.length * 17); }
      pill(g, l.r.rating, x2, top);
      g.fillStyle = INK; g.font = font(450, 13.5); l.comment.forEach((t, i) => g.fillText(t, x3, top + 16 + i * 20));
      y += l.h;
      g.fillStyle = LINE; g.fillRect(M, y - 1, W - 2 * M, 1);
      breaks.push(y);
    }
    y += 4;
  }
  // footer
  y += 28;
  g.fillStyle = INK3; g.font = font(450, 12);
  breaks.push(y - 16);
  for (const para of foot) { for (const t of para) { g.fillText(t, M, y); y += 17; } y += 8; }
  c.breaks = breaks.map((b) => b * D);
  return c;
}
