// Report checklist: how the design holds up under every kind of setting.
//
// Each condition is a full settings object. For each one we measure, without
// a server and without AI:
//   - text contrast: every text colour pair of the design, run through the
//     engine's colour-and-light pipeline (simulateColour), then the WCAG 2
//     ratio against the level that text needs (4.5 : 1, or 3 : 1 if large);
//   - colour distinction: colours that clearly differ on a good day
//     (CIEDE2000 ≥ 15), re-measured after simulation;
//   - legibility: the smallest text's size against the acuity limit;
//   - the sample-only checks: text at 200%, text spacing, dark mode and
//     reduced motion, measured on the real page in a hidden frame.
// Ratings (Good / Poor / Bad) use the author's thresholds, stated in RULES
// and printed on the report.

import { DEFAULTS, simulateColour, pxPerDegree } from '../engine/core.js';
import { SCREENS, ROOMS, DEVICES, HAZY, GLARE, ACUITY, SETTINGS, TRUST, trustFor } from '../engine/methods.js';
import { srgb8ToLab, ciede2000 } from '../engine/colour.js';

export const RULES = {
  distinctAtStart: 15, // ΔE2000: colours that are clearly different on a good day
  colourGood: 10, colourPoor: 5, // ΔE2000 after simulation
  failPoor: 0, failBad: 0.3, // share of text that newly drops below its WCAG level
  reserveGood: 2, reservePoor: 1, // smallest text ÷ acuity limit
  capHeight: 0.7, // cap height as a fraction of font size
  shotText: 12, // assumed smallest text in a screenshot, px
};

const cvd = (id, name, what, severity = 1) => ({ group: 'Eyes', id, name, what, keys: ['cvd'], p: { eyes: { cvd: id, severity } } });
export const CONDITIONS = [
  { group: 'Screen', id: 'good-day', name: 'Good day', what: 'Standard screen, no extra light, typical eyes', keys: [], p: {} },
  { group: 'Screen', id: 'budget', name: SCREENS.budget.name, what: 'Low contrast, half the colour range, in indoor light (300 lux)', keys: ['screen', 'room'], p: { screen: { preset: 'budget' }, room: { light: 'indoor', lux: 300 } } },
  { group: 'Screen', id: 'dimmed', name: 'Dimmed screen', what: 'Standard screen at 40% brightness in indoor light', keys: ['screen', 'room'], p: { screen: { brightness: 0.4 }, room: { light: 'indoor', lux: 300 } } },
  { group: 'Screen', id: 'night-light', name: 'Night light', what: 'Warm tint (3400 K) at 35% brightness in a dark room', keys: ['screen', 'room'], p: { screen: { brightness: 0.35 }, room: { light: 'dark', lux: 1, kelvin: 3400 } } },
  { group: 'Room', id: 'indoor', name: 'Indoor light', what: `Standard screen in ordinary room light (${ROOMS.indoor.lux} lux)`, keys: ['room'], p: { room: { light: 'indoor', lux: ROOMS.indoor.lux } } },
  { group: 'Room', id: 'overcast', name: 'By a window', what: `Overcast daylight on the screen (${ROOMS.overcast.lux.toLocaleString('en-GB')} lux)`, keys: ['room'], p: { room: { light: 'overcast', lux: ROOMS.overcast.lux } } },
  { group: 'Room', id: 'daylight', name: 'Daylight', what: `Standard screen in daylight (${ROOMS.daylight.lux.toLocaleString('en-GB')} lux)`, keys: ['room'], p: { room: { light: 'daylight', lux: ROOMS.daylight.lux } } },
  { group: 'Room', id: 'sun', name: 'Direct sun', what: `Standard screen with the sun on it (${ROOMS.sun.lux.toLocaleString('en-GB')} lux, a worst case)`, keys: ['room'], p: { room: { light: 'sun', lux: ROOMS.sun.lux } } },
  cvd('protanomaly', 'Protanomaly', 'Reds weaker (severity 0.6)', 0.6),
  cvd('deuteranomaly', 'Deuteranomaly', 'Greens weaker (severity 0.6), the most common type', 0.6),
  cvd('tritanomaly', 'Tritanomaly', 'Blues weaker (severity 0.6)', 0.6),
  cvd('protanopia', 'Protanopia', 'No red cones'),
  cvd('deuteranopia', 'Deuteranopia', 'No green cones'),
  cvd('tritanopia', 'Tritanopia', 'No blue cones'),
  cvd('achromatopsia', 'Achromatopsia', 'No colour at all'),
  ...['20/40', '20/80', '20/200'].map((k) => ({ group: 'Eyes', id: `acuity-${k}`, name: `Sharpness ${k}`, what: { '20/40': 'Mildly blurry, like tired eyes or a weak prescription', '20/80': 'Clearly blurry, like reading without needed glasses', '20/200': 'Very blurry: the edge of legal blindness in many countries' }[k], keys: ['sharpness'], p: { eyes: { logmar: ACUITY[k].logmar } } })),
  { group: 'Eyes', id: 'contrast', name: 'Lower contrast sensitivity', what: '70% of contrast kept', keys: ['contrastSens'], p: { eyes: { contrast: 0.7 } } },
  { group: 'Eyes', id: 'hazy', name: 'Hazy lens', what: 'Glare, blur, lower contrast and slight yellowing, as with a cataract', keys: ['hazy'], p: { eyes: { hazy: true } } },
  { group: 'Checks', id: 'text200', name: 'Text at 200%', what: 'WCAG 1.4.4: text resized to 200%', keys: ['checks'], check: 'text200' },
  { group: 'Checks', id: 'spacing', name: 'Text spacing', what: 'WCAG 1.4.12: wider line, letter, word and paragraph spacing', keys: ['checks'], check: 'spacing' },
  { group: 'Checks', id: 'dark', name: 'Dark mode', what: 'The design\'s own dark theme, text contrast re-measured', keys: ['checks'], check: 'dark' },
  { group: 'Checks', id: 'motion', name: 'Reduced motion', what: 'Whether animation stops when someone asks for less motion', keys: ['checks'], check: 'reducedMotion' },
];

const merge = (a, b) => {
  const o = JSON.parse(JSON.stringify(a));
  for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...o[k], ...v } : v;
  return o;
};
// every condition starts from the neutral defaults on the chosen device
export const settingsForCondition = (c, device) => merge(merge(DEFAULTS, { device }), c.p);
export const trustLabels = (c, device) => [...new Set(c.keys.map((k) => trustFor(k, settingsForCondition(c, device))))].map((t) => TRUST[t]);

// ------------------------------------------------------------ colour helpers
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const enc = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const lum = (rgb01) => rgb01.map(lin).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
export const wcag = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const lab01 = (rgb01) => srgb8ToLab(...rgb01.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)));
const dE = (a, b) => ciede2000(lab01(a), lab01(b));
const hex = (rgb255) => '#' + rgb255.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();

// The colour-and-light pipeline, plus the two eye effects that change the
// contrast of text against its own background: contrast loss (scaled
// towards the background in a gamma-2.2 space, as the preview's model does)
// and a hazy lens's veiling glare (a share of the background's light laid
// over the text). Blur is handled separately, by legibility.
function textPair(fg255, bg255, s) {
  let f = simulateColour(fg255, s), b = simulateColour(bg255, s);
  const c = s.eyes.contrast * (s.eyes.hazy ? HAZY.contrast : 1);
  if (c < 1) f = f.map((v, i) => { const pf = lin(v) ** (1 / 2.2), pb = lin(b[i]) ** (1 / 2.2); return enc((pb + c * (pf - pb)) ** 2.2); });
  if (s.eyes.hazy) f = f.map((v, i) => enc((1 - GLARE.amount) * lin(v) + GLARE.amount * lin(b[i])));
  return [f, b];
}

// ------------------------------------------------------------ what the design contains
// From the live sample page: every visible text colour pair, the colours
// that carry meaning, links told apart by colour, and the smallest text.
function parseRgb(str) { const m = str && str.match(/[\d.]+/g); return m ? { rgb: m.slice(0, 3).map(Number), a: m[3] === undefined ? 1 : +m[3] } : null; }
// The colour behind a text: the nearest solid background; for a linear
// gradient, its colour at the centre of the text (first gradient layer).
export function bgOf(el, win) {
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    const cs = win.getComputedStyle(n);
    const c = parseRgb(cs.backgroundColor); if (c && c.a > 0.5) return c.rgb;
    const g = gradientAt(cs.backgroundImage, n.getBoundingClientRect(), el.getBoundingClientRect());
    if (g) return g;
  }
  return [255, 255, 255];
}
function gradientAt(img, box, at) {
  const m = img && img.match(/linear-gradient\((.*?)\)(?:,\s*(?:linear|radial|url)|$)/);
  if (!m) return null;
  const body = m[1] + ')';
  const ang = /^\s*(-?[\d.]+)deg/.exec(body); const a = ((ang ? +ang[1] : 180) * Math.PI) / 180;
  const stops = [...body.matchAll(/(rgba?\([^)]*\))\s*(?:([\d.]+)%)?/g)].map((s) => ({ c: parseRgb(s[1]), p: s[2] === undefined ? null : +s[2] / 100 }));
  if (!stops.length || stops.some((s) => !s.c || s.c.a <= 0.5)) return null;
  stops.forEach((s, i) => { if (s.p === null) s.p = stops.length === 1 ? 0 : i / (stops.length - 1); });
  const L = Math.abs(box.width * Math.sin(a)) + Math.abs(box.height * Math.cos(a)) || 1;
  const dx = at.left + at.width / 2 - (box.left + box.width / 2), dy = at.top + at.height / 2 - (box.top + box.height / 2);
  const t = Math.min(1, Math.max(0, (dx * Math.sin(a) - dy * Math.cos(a)) / L + 0.5));
  let i = stops.findIndex((s) => s.p >= t); if (i <= 0) return stops[Math.max(0, i)].c.rgb;
  const A = stops[i - 1], B = stops[i], f = (t - A.p) / (B.p - A.p || 1);
  return [0, 1, 2].map((k) => Math.round(A.c.rgb[k] + (B.c.rgb[k] - A.c.rgb[k]) * f));
}
const snippet = (t) => { t = t.replace(/\s+/g, ' ').trim(); return t.length > 26 ? t.slice(0, 25) + '…' : t; };

// a short, human name for where a colour is used
function nameFor(el, own, isSvg) {
  if (own) return `'${snippet(own)}'`;
  const holder = el.closest('[class]');
  const cls = holder ? holder.getAttribute('class').split(/\s+/).filter(Boolean) : [];
  if (isSvg) {
    const kind = { rect: 'bars', path: 'line', circle: 'dot', line: 'line', polyline: 'line' }[el.tagName] || 'shape';
    const svg = el.closest('svg'), where = svg?.getAttribute('class')?.split(/\s+/)[0];
    const own2 = holder && holder !== svg ? cls.at(-1) : '';
    return `the ${own2 || ''} ${kind}${where ? ` in the ${where}` : ''}`.replace(/\s+/g, ' ');
  }
  return cls.length ? `the ${[...cls].reverse().join(' ')}` : 'a graphic';
}

export function contentFromPage(doc) {
  const win = doc.defaultView, texts = new Map(), colours = new Map(), links = [];
  let minText = Infinity;
  const W = win.innerWidth, H = Math.max(win.innerHeight, doc.documentElement.scrollHeight);
  for (const el of doc.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.right < 0 || r.left > W || r.bottom < 0 || r.top > H) continue;
    const cs = win.getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    const isSvg = el instanceof win.SVGElement;
    if (own) {
      const fg = parseRgb(isSvg ? cs.fill : cs.color)?.rgb || [0, 0, 0], bg = bgOf(el, win), size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700;
      const key = `${fg}|${bg}|${size >= 24 || (bold && size >= 18.66)}`;
      if (!texts.has(key)) texts.set(key, { fg, bg, large: size >= 24 || (bold && size >= 18.66), label: `'${snippet(own)}'` });
      minText = Math.min(minText, size);
    }
    // colours that carry meaning: chromatic backgrounds and SVG fills/strokes
    const add = (str, label) => { const c = parseRgb(str); if (!c || c.a < 0.5) return; const lab = srgb8ToLab(...c.rgb); if (Math.hypot(lab[1], lab[2]) < 15) return; const k = hex(c.rgb); if (!colours.has(k)) colours.set(k, { rgb: c.rgb, label }); };
    const name = nameFor(el, own, isSvg);
    add(cs.backgroundColor, own ? `the ${name} background` : name);
    if (isSvg && el.tagName !== 'svg' && el.tagName !== 'text') { add(cs.fill, name); add(cs.stroke, name); }
    if (own && el.tagName !== 'A') add(cs.color, name);
    // a link with no underline is told apart from its sentence by colour alone
    if (el.tagName === 'A' && !/underline/.test(cs.textDecorationLine) && el.parentElement) {
      links.push({ a: parseRgb(cs.color).rgb, b: parseRgb(win.getComputedStyle(el.parentElement).color).rgb, label: `the link '${snippet(el.textContent)}' and the text around it` });
    }
  }
  return { texts: [...texts.values()], colours: [...colours.values()], links, minText: Number.isFinite(minText) ? minText : RULES.shotText };
}

// From a screenshot. Text is found locally: the image is cut into small
// blocks; in each, the most common colour is the background, and the colour
// that stands out from it most (in at least a few pixels, and covering under
// half the block) is taken as text on it. Pairs seen in several blocks are
// kept. Anti-aliasing can only make a stroke look lighter than it is, so
// this errs towards lower contrast. Colours that carry meaning are the
// image's main saturated colours.
export function contentFromPixels(img) {
  const { data, width, height } = img, B = 12;
  const q = (i) => ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
  const deq = (k) => [((k >> 10) & 31) * 8 + 4, ((k >> 5) & 31) * 8 + 4, (k & 31) * 8 + 4];
  const labCache = new Map(), labOf = (k) => labCache.get(k) || labCache.set(k, srgb8ToLab(...deq(k))).get(k);
  const pairs = new Map(), global = new Map();
  for (let by = 0; by + B <= height; by += B) for (let bx = 0; bx + B <= width; bx += B) {
    const counts = new Map();
    for (let y = by; y < by + B; y++) for (let x = bx; x < bx + B; x++) { const k = q((y * width + x) * 4); counts.set(k, (counts.get(k) || 0) + 1); }
    let bg = -1, bgN = 0;
    for (const [k, n] of counts) { global.set(k, (global.get(k) || 0) + n); if (n > bgN) { bg = k; bgN = n; } }
    if (bgN < B * B * 0.5) continue; // no clear background here
    let fg = -1, best = 12;
    for (const [k, n] of counts) { if (k === bg || n < 3 || n > B * B * 0.45) continue; const d = ciede2000(labOf(bg), labOf(k)); if (d > best) { best = d; fg = k; } }
    if (fg < 0) continue;
    const key = `${fg}|${bg}`; pairs.set(key, (pairs.get(key) || 0) + 1);
  }
  // merge near-identical pairs, keep those seen in at least 3 blocks
  const merged = [];
  for (const [key, n] of [...pairs].sort((x, y) => y[1] - x[1])) {
    const [f, b] = key.split('|').map(Number);
    const m = merged.find((p) => ciede2000(labOf(p.f), labOf(f)) < 8 && ciede2000(labOf(p.b), labOf(b)) < 8);
    if (m) m.n += n; else merged.push({ f, b, n });
  }
  const texts = merged.filter((p) => p.n >= 3).slice(0, 16).map((p) => ({ fg: deq(p.f), bg: deq(p.b), large: false, label: `${hex(deq(p.f))} on ${hex(deq(p.b))}` }));
  const total = [...global.values()].reduce((x, y) => x + y, 0) || 1;
  const main = [];
  for (const [k, n] of [...global].sort((x, y) => y[1] - x[1])) {
    if (n / total < 0.002 || main.length >= 12) break;
    const lab = labOf(k); if (Math.hypot(lab[1], lab[2]) < 15 || main.some((m) => ciede2000(m.lab, lab) < 8)) continue;
    main.push({ rgb: deq(k), lab, label: hex(deq(k)) });
  }
  return { texts, colours: main, links: [], minText: RULES.shotText, estimated: true };
}

// ------------------------------------------------------------ measuring one condition
function measure(content, s, base) {
  const out = {};
  // text contrast
  const results = content.texts.map((t) => { const [f, b] = textPair(t.fg, t.bg, s); return { ...t, ratio: wcag(f, b), need: t.large ? 3 : 4.5 }; });
  out.texts = results;
  out.failing = results.filter((r) => r.ratio < r.need);
  out.weakest = results.reduce((w, r) => (!w || r.ratio / r.need < w.ratio / w.need ? r : w), null);
  if (base) {
    const passedBefore = new Set(base.texts.filter((r) => r.ratio >= r.need).map((r) => r.label + r.fg + r.bg));
    out.newFails = out.failing.filter((r) => passedBefore.has(r.label + r.fg + r.bg));
    out.newShare = passedBefore.size ? out.newFails.length / passedBefore.size : 0;
    out.closestPass = results.filter((r) => passedBefore.has(r.label + r.fg + r.bg) && r.ratio >= r.need).reduce((w, r) => (!w || r.ratio / r.need < w.ratio / w.need ? r : w), null);
  }
  // colour distinction: pairs clearly different on a good day
  const pairs = [];
  const cs = content.colours;
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) if (dE(cs[i].rgb.map((v) => v / 255), cs[j].rgb.map((v) => v / 255)) >= RULES.distinctAtStart) pairs.push([cs[i], cs[j]]);
  for (const l of content.links) if (dE(l.a.map((v) => v / 255), l.b.map((v) => v / 255)) >= RULES.distinctAtStart) pairs.push([{ rgb: l.a, label: l.label, link: true }, { rgb: l.b }]);
  out.closest = pairs.map(([a, b]) => ({ a, b, d: dE(simulateColour(a.rgb, s), simulateColour(b.rgb, s)) })).reduce((w, p) => (!w || p.d < w.d ? p : w), null);
  // legibility: the smallest text against the acuity limit (5 × MAR for a letter)
  const mar = Math.sqrt(10 ** (2 * s.eyes.logmar) + (s.eyes.hazy ? 10 ** (2 * HAZY.logmar) - 1 : 0));
  const capArcmin = ((RULES.capHeight * content.minText) / pxPerDegree(s)) * 60;
  out.reserve = capArcmin / (5 * mar);
  return out;
}

const RANK = { good: 0, poor: 1, bad: 2 };
const worst = (...r) => r.reduce((a, b) => (RANK[b] > RANK[a] ? b : a), 'good');
const fmt = (r) => `${r < 10 ? r.toFixed(1) : Math.round(r)} : 1`;
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const pairName = (p) => (p.a.link ? p.a.label : `${p.a.label} and ${p.b.label}`);

function rate(c, m, base, content) {
  let notes = [];
  let text = 'good', colour = 'good', legible = 'good';
  const n = content.texts.length;
  if (c.id === 'good-day' || c.check === 'dark') {
    const f = m.failing.length / Math.max(1, n);
    text = f === 0 ? 'good' : f <= RULES.failBad ? 'poor' : 'bad';
    notes.push([text, f === 0 ? `All ${plural(n, 'text colour')} meet WCAG AA; the weakest is ${m.weakest?.label} at ${fmt(m.weakest?.ratio || 21)}.`
      : `${m.failing.length} of ${plural(n, 'text colour')} miss WCAG AA${c.check === 'dark' ? ' in dark mode' : ' even here'}; the weakest is ${m.weakest.label} at ${fmt(m.weakest.ratio)} (needs ${m.weakest.need} : 1).`]);
  } else {
    text = m.newShare <= RULES.failPoor ? 'good' : m.newShare <= RULES.failBad ? 'poor' : 'bad';
    if (m.newFails.length) {
      const w = m.newFails.reduce((a, b) => (b.ratio / b.need < a.ratio / a.need ? b : a));
      notes.push([text, `${plural(m.newFails.length, 'more text colour')} ${m.newFails.length === 1 ? 'drops' : 'drop'} below WCAG AA, worst ${w.label} at ${fmt(w.ratio)}.`]);
    } else notes.push(['good', `All text that met WCAG AA on a good day still does${m.closestPass ? `; closest to the line is ${m.closestPass.label} at ${fmt(m.closestPass.ratio)}` : ''}.`]);
  }
  if (m.closest) {
    colour = m.closest.d >= RULES.colourGood ? 'good' : m.closest.d >= RULES.colourPoor ? 'poor' : 'bad';
    if (colour !== 'good') notes.push([colour, `${pairName(m.closest)} ${colour === 'bad' ? 'look almost the same' : 'become hard to tell apart'} (ΔE ${m.closest.d.toFixed(1)}).`]);
    else if (c.group === 'Eyes' && c.keys.includes('cvd')) notes.push(['good', `Colours stay distinct; the closest pair is ${pairName(m.closest)} (ΔE ${m.closest.d.toFixed(1)}).`]);
  }
  if (c.keys.includes('sharpness') || c.keys.includes('hazy') || c.id === 'good-day') {
    legible = m.reserve >= RULES.reserveGood ? 'good' : m.reserve >= RULES.reservePoor ? 'poor' : 'bad';
    const size = `${content.estimated ? 'about ' : ''}${Math.round(content.minText * 10) / 10} px`;
    notes.push([legible, legible === 'good' ? `The smallest text (${size}) is ${m.reserve.toFixed(1)}× the size this eye can just read.`
      : legible === 'poor' ? `The smallest text (${size}) is only ${m.reserve.toFixed(1)}× the size this eye can just read: slow, tiring reading.`
      : `The smallest text (${size}) is below the size this eye can read at all (${m.reserve.toFixed(1)}×).`]);
  }
  const rating = worst(text, colour, legible);
  // lead with what went wrong; once something has, leave out the all-clear lines
  notes.sort((a, b) => RANK[b[0]] - RANK[a[0]]);
  if (rating !== 'good') notes = notes.filter((x) => x[0] !== 'good');
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  return { rating, comment: notes.slice(0, 2).map((x) => cap(x[1])).join(' ') };
}

// ------------------------------------------------------------ the sample-only checks
function overflowCount(doc) {
  const win = doc.defaultView; let clipped = 0;
  for (const el of doc.body.querySelectorAll('*')) {
    const cs = win.getComputedStyle(el);
    if (!/hidden|clip/.test(cs.overflowX + cs.overflowY) && cs.textOverflow !== 'ellipsis') continue;
    if (el.clientWidth <= 1 && el.clientHeight <= 1) continue; // visually hidden on purpose (screen-reader text)
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) clipped++;
  }
  return { clipped, sideways: doc.documentElement.scrollWidth > win.innerWidth + 1 };
}
async function runCheck(c, frame, content, baseSettings) {
  const doc = frame.contentDocument, cl = doc.documentElement.classList;
  const nextFrame = () => new Promise((r) => frame.contentWindow.requestAnimationFrame(() => r()));
  if (c.check === 'text200' || c.check === 'spacing') {
    cl.add(c.check === 'text200' ? 'bdl-text200' : 'bdl-spacing'); await nextFrame();
    const { clipped, sideways } = overflowCount(doc);
    cl.remove('bdl-text200', 'bdl-spacing'); await nextFrame();
    const rating = sideways || clipped >= 3 ? 'bad' : clipped ? 'poor' : 'good';
    return { rating, comment: rating === 'good' ? 'Everything reflows: no text is cut off and nothing scrolls sideways.'
      : `${sideways ? 'The page scrolls sideways. ' : ''}${clipped ? `${plural(clipped, 'element')} ${clipped === 1 ? 'cuts' : 'cut'} off ${clipped === 1 ? 'its' : 'their'} text.` : ''}`.trim() };
  }
  if (c.check === 'dark') {
    cl.add('bdl-dark'); await nextFrame();
    const dark = contentFromPage(doc);
    cl.remove('bdl-dark'); await nextFrame();
    return rate(c, measure(dark, baseSettings), null, dark);
  }
  if (c.check === 'reducedMotion') {
    const running = doc.getAnimations().filter((a) => a.playState === 'running').length;
    let honours = false;
    for (const sh of doc.styleSheets) for (const r of sh.cssRules) if (r.media && /prefers-reduced-motion/.test(r.media.mediaText)) honours = true;
    if (!running) return { rating: 'good', comment: 'Nothing on the page moves.' };
    return honours ? { rating: 'good', comment: `${plural(running, 'animation')} ${running === 1 ? 'runs' : 'run'}, and the design stops ${running === 1 ? 'it' : 'them'} when reduced motion is asked for.` }
      : { rating: 'bad', comment: `${plural(running, 'animation')} ${running === 1 ? 'keeps' : 'keep'} running even when reduced motion is asked for.` };
  }
  return null;
}

// ------------------------------------------------------------ the whole checklist
// `frame` is a hidden frame holding the sample at the device's width (null
// for a screenshot, whose pixels are given instead).
export async function audit({ device, frame = null, pixels = null }) {
  const content = frame ? contentFromPage(frame.contentDocument) : contentFromPixels(pixels);
  const baseS = settingsForCondition(CONDITIONS[0], device);
  const base = measure(content, baseS);
  const rows = [];
  for (const c of CONDITIONS) {
    const s = settingsForCondition(c, device);
    let r;
    if (c.check) r = frame ? await runCheck(c, frame, content, baseS) : { rating: 'na', comment: 'Checks change the sample\'s own code, so they can\'t run on a screenshot.' };
    else r = rate(c, measure(content, s, base), base, content);
    rows.push({ ...c, ...r, trust: trustLabels(c, device) });
  }
  return { rows, content: { texts: content.texts.length, colours: content.colours.length, minText: content.minText, estimated: !!content.estimated } };
}
