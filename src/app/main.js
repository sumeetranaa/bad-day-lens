// Bad Day Lens — the app shell. One settings object drives everything.

import { DEFAULTS, screenRoom, svgFilter, blurSigmaPx } from '../engine/core.js';
import * as engine from '../engine/core.js';
window.__bdlEngine = engine; // for tests and the curious
import { trustFor } from '../engine/methods.js';
import { SETTINGS, TRUST, SCREENS, ROOMS, SURFACES, DEVICES, ACUITY, LOGMAR_MAX, DAY, LUX_MAX } from '../engine/methods.js';
import { PLANTED, DONE_WELL } from './planted.js';
import { SITUATIONS, DEFAULT_TILES, renderTile, trustOf, composite, descFor, settingsFor, caveatFor } from './report.js';

const $ = (id) => document.getElementById(id);
const clone = (o) => JSON.parse(JSON.stringify(o));
let S = clone(DEFAULTS);
let peeking = false;
let previewScale = 1;

// ------------------------------------------------------------ small builders
const TRUST_ICON = {
  circle: '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4.2" fill="currentColor"/></svg>',
  half: '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5 1a4 4 0 0 1 0 8Z" fill="currentColor"/></svg>',
  square: '<svg viewBox="0 0 10 10"><rect x="1.2" y="1.2" width="7.6" height="7.6" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
};
const trustChip = (key) => {
  const t = TRUST[SETTINGS[key].trust];
  return `<span class="trust${t.shape === 'half' ? ' quiet' : ''}" id="trust-${key}" title="${t.label}">${TRUST_ICON[t.shape]}<span class="t">${t.label}</span></span>`;
};
const cant = (key) => `<details class="cant"><summary>What this can't tell you</summary><p>${SETTINGS[key].cant}</p></details>`;
const GROUP_NAME = { screen: 'Screen', light: 'Room light', surface: 'Screen surface', acuity: 'Sharpness', cvd: 'Colour vision', device: 'Device' };
const seg = (name, options, full = true, extra = '') => `<div class="seg${full ? ' full' : ''}${extra}" role="radiogroup" aria-label="${GROUP_NAME[name] || name}">${Object.entries(options).map(([v, o]) => `<span class="opt"><input type="radio" name="${name}" id="${name}-${v}" value="${v}"><label for="${name}-${v}">${o.name}</label></span>`).join('')}</div>`;
const list = (name, options) => `<div class="list" role="radiogroup" aria-label="${GROUP_NAME[name] || name}">${options.map(([v, label, sub]) => `<span class="opt"><input type="radio" name="${name}" id="${name}-${v}" value="${v}"><label for="${name}-${v}">${label}${sub ? `<span class="sub">${sub}</span>` : ''}</label></span>`).join('')}</div>`;
const setting = (key, name, body) => `<div class="setting"><div class="setting-head"><span class="name">${name}</span>${trustChip(key)}</div>${body}${cant(key)}</div>`;

const CVD = [
  ['typical', 'Typical colour vision'],
  ['protanomaly', 'Protanomaly', 'reds weaker'],
  ['deuteranomaly', 'Deuteranomaly', 'greens weaker'],
  ['tritanomaly', 'Tritanomaly', 'blues weaker'],
  ['protanopia', 'Protanopia', 'no red cones'],
  ['deuteranopia', 'Deuteranopia', 'no green cones'],
  ['tritanopia', 'Tritanopia', 'no blue cones'],
  ['achromatopsia', 'Achromatopsia', 'no colour'],
];

function buildPanel() {
  $('panel').innerHTML = `
    <p class="legend-trust">${['standard', 'approx', 'checks'].map((k) => `<span>${TRUST_ICON[TRUST[k].shape]}${TRUST[k].label}</span>`).join('')}</p>
    <section class="group" aria-labelledby="g-screen">
      <h2 id="g-screen">Screen</h2>
      <p class="why">What the display does to your design.</p>
      ${setting('screen', 'Screen', `${seg('screen', SCREENS, true, ' grid3 wrap')}
        <div class="range" style="margin-top:12px"><input type="range" id="brightness" min="0.2" max="1" step="0.05" aria-label="Brightness"><output id="brightness-out"></output></div>
        <div class="range" style="margin-top:12px"><span class="lbl">Night light</span><input type="range" id="kelvin" min="2700" max="6500" step="100" aria-label="Screen warmth (night light), in kelvin"><output id="kelvin-out"></output></div>
        <p class="fact-note" id="brightness-note"></p>
        <div class="facts" id="facts"></div><p class="fact-note" id="fact-note"></p>`)}
    </section>
    <section class="group" aria-labelledby="g-room">
      <h2 id="g-room">Room</h2>
      <p class="why">The light that falls on the screen.</p>
      ${setting('day', 'Time of day', `<div class="day" id="day-wrap">
          <input type="range" id="time" min="6" max="22" step="0.25" aria-label="Time of day" aria-describedby="day-caption" aria-valuetext="Not set">
          <svg class="arc" viewBox="0 0 300 70" aria-hidden="true"><path d="M10 64 Q150 -18 290 64" class="arc-path"/><line x1="0" y1="64" x2="300" y2="64" class="horizon"/><g id="sunmoon"><circle r="7" class="sun"/></g></svg>
          <div class="day-row"><output id="time-out"></output><span id="day-caption" class="caption"></span></div>
        </div>`)}
      ${setting('room', 'Light', `${seg('light', ROOMS, true, ' grid3')}
        <div class="range" style="margin-top:12px"><input type="range" id="lux" min="0" max="${Math.log10(LUX_MAX).toFixed(3)}" step="0.01" aria-label="Light level in lux"><output id="lux-out"></output></div>
        <div style="margin-top:10px">${seg('surface', SURFACES)}</div>`)}
    </section>
    <section class="group" aria-labelledby="g-eyes">
      <h2 id="g-eyes">Eyes</h2>
      <p class="why">How it arrives.</p>
      ${setting('cvd', 'Colour vision', `${list('cvd', CVD)}
        <div class="range" style="margin-top:8px" id="sev-row"><input type="range" id="severity" min="0.1" max="1" step="0.1" aria-label="Severity"><output id="severity-out"></output></div>`)}
      ${setting('sharpness', 'Sharpness', `${seg('acuity', ACUITY)}
        <div class="range" style="margin-top:10px"><input type="range" id="logmar" min="0" max="${LOGMAR_MAX}" step="0.05" aria-label="Acuity in logMAR"><output id="logmar-out"></output></div>
        <p class="fact-note" id="distance-note"></p>`)}
      ${setting('contrastSens', 'Contrast sensitivity', `<div class="range"><span class="lbl">Contrast kept</span><input type="range" id="contrast" min="0.3" max="1" step="0.05" aria-label="Contrast kept"><output id="contrast-out"></output></div>`)}
      ${setting('hazy', 'Hazy lens', `<label class="toggle"><span>Glare, blur, lower contrast and a slight yellowing together</span><input type="checkbox" class="switch" id="hazy" role="switch"></label>`)}
    </section>
    <section class="group" aria-labelledby="g-checks">
      <h2 id="g-checks">Checks</h2>
      <p class="why">Real rules, applied to the sample.</p>
      ${setting('checks', 'On the sample', `
        <label class="toggle"><span>Text at 200%</span><input type="checkbox" class="switch" id="text200" role="switch"></label>
        <label class="toggle"><span>Text spacing (WCAG 1.4.12)</span><input type="checkbox" class="switch" id="spacing" role="switch"></label>
        <label class="toggle"><span>Reduced motion</span><input type="checkbox" class="switch" id="reducedMotion" role="switch"></label>
        <label class="toggle"><span>Dark mode</span><input type="checkbox" class="switch" id="dark" role="switch"></label>
        <label class="toggle"><span>Show me where</span><input type="checkbox" class="switch" id="where" role="switch"></label>
        <ol class="planted" id="planted" hidden>${PLANTED.map((p) => `<li><b>${p.n}</b><span><strong>${p.title}.</strong> ${p.text}${p.axe ? '' : ' <em>An automated checker misses this one.</em>'}</span></li>`).join('')}<li class="well"><span>${DONE_WELL}</span></li></ol>
        <p class="fact-note" id="checks-note" hidden>Checks work on the sample only; they can't change a screenshot.</p>
        <p class="fact-note">Click any text in the sample to check its contrast.</p>`)}
    </section>
    <div class="readout" aria-live="polite"><div class="big"><b id="ratio">21 : 1</b><span>black on white, on this screen in this light</span></div>
      <div class="band" aria-hidden="true"><div class="fill" id="band-fill"></div><div class="mark" id="band-mark"></div></div>
      <small id="ratio-note"></small></div>`;
  $('device').innerHTML = Object.entries(DEVICES).map(([v, d]) => `<span class="opt"><input type="radio" name="device" id="device-${v}" value="${v}"><label for="device-${v}">${d.name}</label></span>`).join('');

  const on = (sel, ev, fn) => document.querySelectorAll(sel).forEach((el) => el.addEventListener(ev, () => { fn(el); update(); }));
  on('input[name=device]', 'change', (el) => (S.device = el.value));
  on('input[name=screen]', 'change', (el) => (S.screen.preset = el.value));
  on('#brightness', 'input', (el) => (S.screen.brightness = +el.value));
  on('input[name=light]', 'change', (el) => { S.room.light = el.value; S.room.lux = ROOMS[el.value].lux; S.room.time = null; });
  on('#lux', 'input', (el) => { S.room.time = null; const v = +el.value; S.room.lux = v < 0.05 ? 0 : Math.round(10 ** v); S.room.light = nearestRoom(S.room.lux); });
  on('input[name=surface]', 'change', (el) => (S.room.surface = el.value));
  on('#kelvin', 'input', (el) => { S.room.kelvin = +el.value; S.room.time = null; });
  on('input[name=cvd]', 'change', (el) => (S.eyes.cvd = el.value));
  on('#severity', 'input', (el) => (S.eyes.severity = +el.value));
  on('input[name=acuity]', 'change', (el) => (S.eyes.logmar = ACUITY[el.value].logmar));
  on('#logmar', 'input', (el) => (S.eyes.logmar = +el.value));
  on('#contrast', 'input', (el) => (S.eyes.contrast = +el.value));
  on('#hazy', 'change', (el) => (S.eyes.hazy = el.checked));
  for (const k of ['text200', 'spacing', 'reducedMotion', 'dark', 'where']) on('#' + k, 'change', (el) => (S.checks[k] = el.checked));
  on('#time', 'input', (el) => setTime(+el.value));
}

const nearestRoom = (lux) => Object.entries(ROOMS).reduce((best, [k, r]) => (Math.abs(Math.log10(r.lux + 1) - Math.log10(lux + 1)) < Math.abs(Math.log10(ROOMS[best].lux + 1) - Math.log10(lux + 1)) ? k : best), 'asis');
const fmtLux = (l) => (l === 0 ? 'none added' : `${l.toLocaleString('en-GB')} lux`);

// ------------------------------------------------------------ sync UI ← S
function sync() {
  const check = (name, v) => document.querySelectorAll(`input[name=${name}]`).forEach((el) => (el.checked = el.value === v));
  check('device', S.device); check('screen', S.screen.preset); check('light', S.room.light); check('surface', S.room.surface); check('cvd', S.eyes.cvd);
  const acu = Object.entries(ACUITY).find(([, a]) => Math.abs(a.logmar - S.eyes.logmar) < 0.01);
  check('acuity', acu ? acu[0] : '');
  $('brightness-note').textContent = S.room.lux > 0 ? '' : 'With no light on the screen, brightness doesn\'t change contrast in this model (the preview is shown relative to white).';
  $('brightness-note').hidden = S.room.lux > 0;
  $('brightness').value = S.screen.brightness; $('brightness-out').textContent = `${Math.round(S.screen.brightness * 100)}% bright`;
  $('lux').value = S.room.lux ? Math.log10(S.room.lux) : 0; $('lux-out').textContent = fmtLux(S.room.lux);
  $('kelvin').value = S.room.kelvin; $('kelvin-out').textContent = S.room.kelvin >= 6500 ? 'off' : `${S.room.kelvin} K`;
  $('severity').value = S.eyes.severity; $('severity-out').textContent = `severity ${S.eyes.severity.toFixed(1)}`;
  $('sev-row').hidden = !['protanomaly', 'deuteranomaly', 'tritanomaly'].includes(S.eyes.cvd);
  $('logmar').value = S.eyes.logmar; $('logmar-out').textContent = `logMAR ${S.eyes.logmar.toFixed(2)}`;
  $('contrast').value = S.eyes.contrast; $('contrast-out').textContent = S.eyes.contrast >= 1 ? 'typical' : `${Math.round(S.eyes.contrast * 100)}%`;
  $('hazy').checked = S.eyes.hazy;
  for (const k of ['text200', 'spacing', 'reducedMotion', 'dark', 'where']) { $(k).checked = !!S.checks[k]; $(k).disabled = !$('shot').hidden; }
  $('checks-note').hidden = $('shot').hidden;
  $('planted').hidden = !S.checks.where || !$('shot').hidden;
  syncDay();

  const ct = TRUST[trustFor('cvd', S)];
  $('trust-cvd').innerHTML = `${TRUST_ICON[ct.shape]}<span class="t">${ct.label}</span>`; $('trust-cvd').title = ct.label; $('trust-cvd').classList.toggle('quiet', ct.shape === 'half');
  const scr = SCREENS[S.screen.preset];
  $('facts').innerHTML = `<div class="fact"><b>${Math.round(scr.peakNits * S.screen.brightness)}</b><span>nits now</span></div><div class="fact"><b>${Number.isFinite(scr.contrast) ? scr.contrast + ':1' : 'ideal'}</b><span>native contrast</span></div><div class="fact"><b>${scr.gamut < 1 ? '≈' + Math.round(scr.gamut * 100) + '%' : 'full'}</b><span>sRGB coverage</span></div>`;
  $('fact-note').textContent = S.screen.preset === 'reference' && (S.screen.brightness < 1 || S.room.kelvin < 6500) ? 'An idealised display, here dimmed or warmed by your settings.' : scr.note;
  // One metric everywhere: the WCAG contrast formula on simulated colours
  // (the same one click-to-check uses). Black on white is the most any
  // colours can reach on this screen in this light.
  // light only: eye settings and night-light tint aren't part of this number
  // (a warm tint lowers white's luminance without losing real contrast)
  const sr = { ...clone(S), eyes: clone(DEFAULTS.eyes), room: { ...clone(S.room), kelvin: 6500 } };
  const r = ratio(engine.simulateColour([0, 0, 0], sr), engine.simulateColour([255, 255, 255], sr));
  $('ratio').textContent = `${r < 10 ? r.toFixed(1) : Math.round(r)} : 1`;
  // band: log scale from 1 : 1 to 21 : 1, with WCAG's 4.5 : 1 marked
  const pos = (v) => Math.min(1, Math.max(0, Math.log(v) / Math.log(21)));
  $('band-fill').style.width = `${(pos(r) * 100).toFixed(1)}%`;
  $('band-mark').style.left = `${(pos(4.5) * 100).toFixed(1)}%`;
  const phys = screenRoom(S).contrastRatio;
  const physTxt = !Number.isFinite(phys) ? 'unlimited' : phys >= 1000 ? 'over 1000 : 1' : `${phys < 10 ? phys.toFixed(1) : Math.round(phys)} : 1`;
  $('ratio-note').textContent = r > 20.5 ? 'The full 21 : 1. Nothing is washing the screen out.' : `Down from 21 : 1 by the WCAG formula, which adds its own allowance for room light, so it reads lower than the screen's physical white-to-black ratio (${physTxt}). WCAG asks 4.5 : 1 for body text (the mark). Click text in the sample to check it.`;
  const dev = DEVICES[S.device];
  $('distance-note').textContent = `Assumes ${S.eyes.distanceCm || dev.distanceCm} cm from a ${dev.name.toLowerCase()} screen. Blur here: ${blurSigmaPx(S).toFixed(1)} px.`;
}

// ------------------------------------------------------------ preview
function layout() {
  const dev = DEVICES[S.device];
  const frame = $('device-frame');
  frame.className = `device ${S.device}`;
  const scr = $('screen');
  const pad = { desktop: [28, 44], tablet: [44, 44], mobile: [24, 24] }[S.device];
  const stage = $('stage');
  const chrome = $('situations').offsetHeight + document.querySelector('.peek').offsetHeight + 2 * 14 + 48;
  const availW = stage.clientWidth - 48, availH = stage.clientHeight - chrome;
  let h = dev.h;
  let s = Math.min(1, availW / (dev.w + pad[0]), availH / (dev.h + pad[1]));
  if (innerWidth < 900) {
    // narrow window: fit the width so text stays readable; the screen is cut
    // to the stage height and scrolls inside
    s = Math.min(1, availW / (dev.w + pad[0]));
    h = Math.round(Math.max(200, Math.min(dev.h, availH / s - pad[1])));
  }
  scr.style.width = `${dev.w}px`;
  scr.style.height = `${h}px`;
  const fw = dev.w + pad[0], fh = h + pad[1];
  frame.style.transform = `scale(${s})`;
  previewScale = s;
  $('slot').style.width = `${fw * s}px`;
  $('slot').style.height = `${fh * s}px`;
}

function applyChecks() {
  for (const id of ['sample', 'sample-orig']) {
    const doc = $(id).contentDocument;
    if (!doc || !doc.documentElement) continue;
    const c = doc.documentElement.classList;
    c.toggle('bdl-text200', S.checks.text200);
    c.toggle('bdl-spacing', S.checks.spacing);
    c.toggle('bdl-reduced', S.checks.reducedMotion);
    c.toggle('bdl-dark', S.checks.dark);
    c.toggle('bdl-where', !!S.checks.where && id === 'sample');
  }
}

function update() {
  layout();
  // blur sizes are chosen in device pixels: the preview's scale × the display's pixel ratio
  $('filters').innerHTML = svgFilter(S, 'bdl', { pxScale: previewScale * (window.devicePixelRatio || 1) });
  $('sample').classList.add('filtered');
  $('shot').classList.add('filtered');
  $('screen').classList.toggle('peeking', peeking);
  applyChecks();
  writeHash();
  sync();
  syncSituations();
  // an open contrast check follows the settings, however they were changed
  if (!$('check').hidden && lastCheck?.el.isConnected) checkElement(lastCheck.el, lastCheck.ev);
  requestAnimationFrame(updateCue);
  layout();
}

// ------------------------------------------------------------ peek
function setPeek(on) {
  if (on === peeking) return;
  peeking = on;
  $('peek').setAttribute('aria-pressed', String(on));
  $('peek').querySelector('span').textContent = on ? 'Showing original' : 'Show original';
  update();
}

// ------------------------------------------------------------ upload
// Screenshots never leave the device: they are decoded locally, downscaled
// on a canvas if needed, and shown from an in-memory object URL.
export const MAX_SIDE = 4096; // longest side kept, in pixels (aspect ratio preserved)
const MAX_BYTES = 40 * 1024 * 1024;
const TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function toast(msg, kind = 'info') {
  const el = $('toast');
  el.textContent = msg;
  el.dataset.kind = kind;
  el.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('show'), 3200);
}

async function loadImage(file, how = 'added') {
  if (!file) return toast("That didn't contain an image. Try a PNG, JPG or WebP screenshot.", 'error');
  if (!TYPES.includes(file.type)) return toast(`${file.type ? file.type.replace('image/', '').toUpperCase() : 'That file'} isn't supported. Use a PNG, JPG or WebP screenshot.`, 'error');
  if (file.size > MAX_BYTES) return toast('That image is over 40 MB. Try a smaller screenshot.', 'error');
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { return toast("That image couldn't be opened. It may be damaged.", 'error'); }
  let url;
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  if (scale < 1) {
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    url = URL.createObjectURL(blob);
    toast(`Scaled down to ${c.width} × ${c.height} to keep things quick. It stays on your device.`);
  } else {
    url = URL.createObjectURL(file);
    toast(`Screenshot ${how}. It stays on your device.`);
  }
  bmp.close?.();
  const img = $('shot');
  if (img.dataset.url) URL.revokeObjectURL(img.dataset.url);
  img.dataset.url = url;
  img.onload = () => { img.hidden = false; $('shot-orig').src = url; $('shot-orig').hidden = false; $('sample').hidden = true; $('sample-orig').hidden = true; $('remove').hidden = false; document.body.classList.add('has-shot'); update(); };
  img.src = url;
}

function removeImage() {
  const img = $('shot');
  if (img.dataset.url) URL.revokeObjectURL(img.dataset.url);
  img.removeAttribute('src'); delete img.dataset.url;
  img.hidden = true; $('shot-orig').hidden = true; $('shot-orig').removeAttribute('src'); $('sample').hidden = false; $('sample-orig').hidden = false; $('remove').hidden = true;
  document.body.classList.remove('has-shot');
  update();
}

// ------------------------------------------------------------ day slider
// Time of day sets light, brightness and warmth through an assumed curve
// (DAY in methods.js; Approximation). Light is interpolated in log lux.
function dayAt(t) {
  const k = DAY.keys;
  let i = k.findIndex((p) => p.t >= t);
  if (i <= 0) return { ...k[Math.max(0, i)], caption: k[Math.max(0, i)].caption };
  const a = k[i - 1], b = k[i], f = (t - a.t) / (b.t - a.t);
  const lux = Math.round(10 ** (Math.log10(a.lux) + (Math.log10(b.lux) - Math.log10(a.lux)) * f));
  return { lux, brightness: +(a.brightness + (b.brightness - a.brightness) * f).toFixed(2), kelvin: Math.round((a.kelvin + (b.kelvin - a.kelvin) * f) / 100) * 100, caption: (f < 0.5 ? a : b).caption };
}
function setTime(t) {
  const d = dayAt(t);
  S.room.time = t; S.room.lux = d.lux; S.room.light = nearestRoom(d.lux); S.room.kelvin = d.kelvin; S.screen.brightness = d.brightness;
}
function nearestTime(lux) {
  let best = 12, err = Infinity;
  for (let t = 6; t <= 22; t += 0.25) { const e = Math.abs(Math.log10(Math.max(1, dayAt(t).lux)) - Math.log10(Math.max(1, lux))); if (e < err - 1e-9) { err = e; best = t; } }
  return best;
}
function syncDay() {
  const t = S.room.time;
  // not set: the thumb waits at the time of day whose light is closest to the current room
  $('time').value = t ?? nearestTime(S.room.lux);
  $('day-wrap').classList.toggle('off', t == null);
  $('time').setAttribute('aria-valuetext', t == null ? 'Not set' : `${String(Math.floor(t)).padStart(2, '0')}:${String(Math.round((t % 1) * 60)).padStart(2, '0')}, ${dayAt(t).caption}`);
  $('time-out').textContent = t == null ? 'Not set' : `${String(Math.floor(t)).padStart(2, '0')}:${String(Math.round((t % 1) * 60)).padStart(2, '0')}`;
  $('day-caption').textContent = t == null ? 'Drag to let light, brightness and warmth follow a typical day.' : dayAt(t).caption;
  const p = ((t ?? 6) - 6) / 16; // 0..1 across the arc (hidden while not set)
  // point on the quadratic arc M10 64 Q150 -18 290 64
  const x = 10 + 280 * p, y = 64 - 164 * p * (1 - p);
  const night = t != null && (t < 6.75 || t > 19);
  $('sunmoon').setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  $('sunmoon').innerHTML = night ? '<path d="M3 -7a7 7 0 1 0 4 12.5 5.5 5.5 0 1 1 -4 -12.5Z" class="moon"/>' : '<circle r="7" class="sun"/>';
}

// ------------------------------------------------------------ permalink
// Settings (never images) live in the URL hash, so a setup can be shared.
const toB64 = (str) => btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64 = (b) => decodeURIComponent(escape(atob(b.replace(/-/g, '+').replace(/_/g, '/'))));
let hashTimer = 0;
function writeHash() {
  clearTimeout(hashTimer);
  hashTimer = setTimeout(() => history.replaceState(null, '', `#s=${toB64(JSON.stringify(S))}`), 150);
}
function readHash() {
  const m = location.hash.match(/#s=([\w-]+)/);
  if (!m) return null;
  try {
    const o = JSON.parse(fromB64(m[1]));
    if (o.v !== DEFAULTS.v) return null;
    return normalise(o);
  } catch { return null; }
}
// fill any missing field from the defaults, so every settings object has the same shape
// and replace anything unknown or out of range, so an old or edited link can never stop the app
function normalise(o) {
  const d = clone(DEFAULTS);
  o = o && typeof o === 'object' ? o : {};
  const pick = (v, keys, dflt) => (typeof v === 'string' && Object.hasOwn(keys, v) ? v : dflt);
  const num = (v, lo, hi, dflt) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt);
  const obj = (v) => (v && typeof v === 'object' ? v : {});
  const sc = obj(o.screen), rm = obj(o.room), ey = obj(o.eyes), ck = obj(o.checks);
  const cvds = Object.fromEntries(CVD.map(([v]) => [v, 1]));
  return {
    v: d.v,
    device: pick(o.device, DEVICES, d.device),
    screen: { preset: pick(sc.preset, SCREENS, d.screen.preset), brightness: num(sc.brightness, 0.05, 1, d.screen.brightness) },
    room: { light: pick(rm.light, ROOMS, d.room.light), lux: num(rm.lux, 0, LUX_MAX, d.room.lux), surface: pick(rm.surface, SURFACES, d.room.surface),
      kelvin: num(rm.kelvin, 1667, 6500, d.room.kelvin), time: rm.time == null ? null : num(rm.time, 6, 22, null) },
    eyes: { cvd: pick(ey.cvd, cvds, d.eyes.cvd), severity: num(ey.severity, 0.1, 1, d.eyes.severity), logmar: num(ey.logmar, 0, LOGMAR_MAX, d.eyes.logmar),
      distanceCm: ey.distanceCm == null ? null : num(ey.distanceCm, 10, 200, null), contrast: num(ey.contrast, 0.1, 1, d.eyes.contrast), hazy: ey.hazy === true },
    checks: Object.fromEntries(Object.keys(d.checks).map((k) => [k, ck[k] === true])),
  };
}

// ------------------------------------------------------------ click to check
// Click text in the sample: its colours run through the same engine
// (colour and light only — spatial effects like blur are not included).
const lum = (rgb) => rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const parseRgb = (str) => { const m = str.match(/[\d.]+/g); return m ? { rgb: m.slice(0, 3).map(Number), a: m[3] === undefined ? 1 : +m[3] } : null; };
function bgOf(el, win) {
  for (let n = el; n; n = n.parentElement) { const c = parseRgb(win.getComputedStyle(n).backgroundColor); if (c && c.a > 0.5) return c.rgb; }
  return [255, 255, 255];
}
let lastCheck = null;
function checkElement(el, ev) {
  lastCheck = { el, ev: { clientX: ev.clientX, clientY: ev.clientY } };
  const win = $('sample').contentWindow;
  const fg = parseRgb(win.getComputedStyle(el).color).rgb, bg = bgOf(el, win);
  const before = ratio(fg.map((v) => v / 255), bg.map((v) => v / 255));
  const after = ratio(engine.simulateColour(fg, S), engine.simulateColour(bg, S));
  const size = parseFloat(win.getComputedStyle(el).fontSize), bold = +win.getComputedStyle(el).fontWeight >= 700;
  const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
  const pop = $('check');
  const sw = (rgb) => `<i style="background:rgb(${rgb.join(',')})"></i>`;
  const simFg = engine.simulateColour(fg, S).map((v) => Math.round(v * 255)), simBg = engine.simulateColour(bg, S).map((v) => Math.round(v * 255));
  pop.innerHTML = `<div class="check-row">${sw(fg)}${sw(bg)}<b>${before.toFixed(1)} : 1</b><span>on a good day</span></div>
    <div class="check-row">${sw(simFg)}${sw(simBg)}<b>${after.toFixed(1)} : 1</b><span>with these settings</span></div>
    <p>WCAG AA asks ${need === 3 ? '3 : 1 for large text' : '4.5 : 1 for body text'}. On a good day this ${before >= need ? 'meets' : "doesn't meet"} it; with these settings it measures ${after.toFixed(1)} : 1. WCAG doesn't define lighting, so treat this as a yardstick.</p>
    <p class="muted">Colour and light only: blur, contrast kept and the hazy lens's glare aren't included.</p>
    <button type="button" class="link close-check" id="check-close">Close</button>`;
  const fr = $('sample').getBoundingClientRect();
  const x = fr.left + ev.clientX * previewScale, y = fr.top + ev.clientY * previewScale;
  pop.hidden = false;
  const w = pop.offsetWidth, h = pop.offsetHeight;
  pop.style.left = `${Math.min(innerWidth - w - 12, Math.max(12, x - w / 2))}px`;
  pop.style.top = `${y + 14 + h > innerHeight - 40 ? y - h - 14 : y + 14}px`;
  if (ev.keyboard) { checkReturn = el; pop.focus(); }
}
let checkReturn = null;
function closeCheck() {
  $('check').hidden = true;
  if (checkReturn) { checkReturn.focus(); checkReturn = null; }
}
function wireSample() {
  const doc = $('sample').contentDocument;
  if (!doc || doc.__bdlWired) return;
  doc.__bdlWired = true;
  let timer = 0, held = false;
  doc.addEventListener('pointerdown', () => { held = false; clearTimeout(timer); timer = setTimeout(() => { held = true; setPeek(true); }, 280); });
  const end = () => { clearTimeout(timer); if (held) { setPeek(false); } };
  doc.addEventListener('pointerup', end);
  doc.addEventListener('pointercancel', end);
  // keyboard route to click-to-check: text in the sample becomes focusable here
  // (in the tool only); Enter or Space on it runs the check
  // One tab stop for all of them (roving tabindex): arrow keys move between texts.
  const texts = [...doc.querySelectorAll('h1, .stop-meta, .updated, h2, .dest b, .dest span, .chip, .when, .note, .legend, .balance, .sub, .fine')];
  texts.forEach((n, i) => { n.tabIndex = i === 0 ? 0 : -1; n.dataset.bdlText = i; });
  doc.addEventListener('keydown', (e) => {
    const i = e.target?.dataset?.bdlText;
    if (i !== undefined && /^Arrow(Down|Right|Up|Left)$/.test(e.key)) {
      e.preventDefault();
      const j = Math.max(0, Math.min(texts.length - 1, +i + (/Down|Right/.test(e.key) ? 1 : -1)));
      texts[+i].tabIndex = -1; texts[j].tabIndex = 0; texts[j].focus();
      return;
    }
  });
  doc.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target; if (!el || el === doc.body || !el.textContent.trim()) return;
    e.preventDefault();
    const r = el.getBoundingClientRect();
    checkElement(el, { clientX: r.left + r.width / 2, clientY: r.bottom, keyboard: true });
  });
  doc.addEventListener('click', (e) => {
    e.preventDefault();
    if (held) { held = false; return; }
    const el = e.target.closest('p, span, b, a, h1, h2, li, button, strong, text') || e.target;
    if (el && el.textContent.trim()) checkElement(el, e);
  });
  // keep the original layer scrolled with the condition layer
  const orig = $('sample-orig');
  doc.addEventListener('scroll', () => { orig.contentWindow?.scrollTo(0, $('sample').contentWindow.scrollY); updateCue(); }, { passive: true });
  updateCue();
}

// ------------------------------------------------------------ situations
// The same named situations as the report, one click each.
const QUICK = ['typical', 'noon-bus', 'direct-sun', 'budget', 'dim-evening', 'deuteranomaly', 'tired', 'hazy'];
const same = (a, b) => { const x = clone(a), y = clone(b); x.room.time = y.room.time = null; x.checks.where = y.checks.where = false; return JSON.stringify(x) === JSON.stringify(y); };
function buildSituations() {
  $('situations').innerHTML = QUICK.map((id) => { const sit = SITUATIONS.find((s) => s.id === id); return `<button type="button" class="sit" data-id="${id}" aria-pressed="false" title="${sit.desc}">${sit.name}</button>`; }).join('');
  // the edge fade hints that the chips scroll; it goes once the last chip is in view
  const fadeEnd = () => { const el = $('situations'); el.classList.toggle('at-end', el.scrollLeft + el.clientWidth >= el.scrollWidth - 4); };
  $('situations').addEventListener('scroll', fadeEnd, { passive: true }); addEventListener('resize', fadeEnd); requestAnimationFrame(fadeEnd);
  $('situations').addEventListener('click', (e) => {
    const b = e.target.closest('.sit'); if (!b) return;
    const sit = SITUATIONS.find((s) => s.id === b.dataset.id);
    S = normalise(settingsFor(sit, S, { fixedImage: !$('shot').hidden }));
    update();
  });
}
function activeSummary() {
  const d = DEFAULTS, parts = [];
  if (S.screen.preset !== d.screen.preset) parts.push(SCREENS[S.screen.preset].name);
  if (S.screen.brightness !== 1) parts.push(`${Math.round(S.screen.brightness * 100)}% bright`);
  if (S.room.kelvin < 6500) parts.push(`night light ${S.room.kelvin} K`);
  if (S.room.time != null) parts.push(dayAt(S.room.time).caption.toLowerCase());
  else if (S.room.lux > 0) parts.push(fmtLux(S.room.lux));
  if (S.eyes.cvd !== 'typical') parts.push(`${CVD.find(([v]) => v === S.eyes.cvd)[1].toLowerCase()}${['protanomaly', 'deuteranomaly', 'tritanomaly'].includes(S.eyes.cvd) ? ' ' + S.eyes.severity.toFixed(1) : ''}`);
  if (S.eyes.logmar > 0) parts.push(`logMAR ${S.eyes.logmar.toFixed(2)}`);
  if (S.eyes.contrast < 1) parts.push(`${Math.round(S.eyes.contrast * 100)}% contrast kept`);
  if (S.eyes.hazy) parts.push('hazy lens');
  const ck = { text200: 'text 200%', spacing: 'text spacing', reducedMotion: 'reduced motion', dark: 'dark mode' };
  for (const [k, v] of Object.entries(ck)) if (S.checks[k]) parts.push(v);
  return parts;
}
function syncSituations() {
  document.querySelectorAll('.sit').forEach((b) => {
    const sit = SITUATIONS.find((s) => s.id === b.dataset.id);
    b.setAttribute('aria-pressed', String(same(normalise(settingsFor(sit, S, { fixedImage: !$('shot').hidden })), S)));
  });
  const parts = activeSummary();
  $('active').innerHTML = parts.length
    ? `<span class="lbl">Active</span> ${parts.join(' · ')} <button type="button" class="link" id="reset">Reset</button><button type="button" class="link" id="copy-link">Copy link</button>`
    : `<span class="lbl">Active</span> nothing yet: a good day. <button type="button" class="link" id="copy-link">Copy link</button>`;
}
async function copyLink() {
  history.replaceState(null, '', `#s=${toB64(JSON.stringify(S))}`);
  try { await navigator.clipboard.writeText(location.href); toast('Link copied. It opens these settings (not your screenshot).'); }
  catch { toast('Copy the address bar: it holds these settings.'); }
}

// ------------------------------------------------------------ share report
// Six situations rendered with the reference engine. The sample is laid out
// at each device's width in a hidden frame, then rasterised.
let report = null;
const tileHtml = (i, id) => `<figure class="tile" data-i="${i}">
  <div class="tile-img"><canvas aria-hidden="true"></canvas><span class="busy">Working it out…</span></div>
  <figcaption><select aria-label="Situation for tile ${i + 1}">${SITUATIONS.map((s) => `<option value="${s.id}"${s.id === id ? ' selected' : ''}>${s.name}</option>`).join('')}</select>
  <span class="desc"></span><span class="chips"></span></figcaption></figure>`;

function hiddenFrame(w, h) {
  return new Promise((resolve) => {
    const f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    f.style.cssText = `position:fixed;left:-20000px;top:0;width:${w}px;height:${h}px;border:0;visibility:hidden`;
    f.onload = () => {
      const c = f.contentDocument.documentElement.classList;
      c.toggle('bdl-text200', S.checks.text200); c.toggle('bdl-spacing', S.checks.spacing);
      c.toggle('bdl-reduced', true); c.toggle('bdl-dark', S.checks.dark);
      f.contentDocument.fonts.ready.then(() => resolve(f));
    };
    f.src = $('sample').src;
    document.body.appendChild(f);
    report.frames.push(f);
  });
}

async function drawTile(i) {
  const fig = $('tiles').children[i];
  const sit = SITUATIONS.find((s) => s.id === report.ids[i]);
  // checks restyle the sample's own CSS, so they never apply to a screenshot
  const checksOn = !report.ctx.shot && Object.entries(S.checks).some(([k, v]) => v && k !== 'where');
  fig.querySelector('.desc').textContent = descFor(sit, !!report.ctx.shot);
  fig.querySelector('.chips').innerHTML = trustOf(sit, checksOn, S).map((t) => `<span class="trust">${TRUST_ICON[t.shape]}${t.label}</span>`).join('') || '<span class="muted">No simulation</span>';
  fig.classList.add('working');
  const job = (report.jobs[i] = Symbol(i));
  await new Promise((r) => setTimeout(r, 30)); // let the label paint first
  try {
    const { img, settings } = await renderTile(report.ctx, sit, S);
    if (report.jobs[i] !== job) return;
    const cv = fig.querySelector('canvas');
    cv.width = img.width; cv.height = img.height;
    cv.getContext('2d').putImageData(img, 0, 0);
    report.tiles[i] = { sit, img, device: settings.device, caveat: caveatFor(settings), trust: trustOf(sit, checksOn, S) };
    fig.querySelector('.desc').textContent = [descFor(sit, !!report.ctx.shot), caveatFor(settings)].filter(Boolean).join('. ');
    fitTiles();
  } catch (err) {
    console.warn(err);
    fig.querySelector('.busy').textContent = "This tile couldn't be drawn in this browser.";
    fig.classList.add('failed');
  }
  fig.classList.remove('working');
}

// one scale for every tile in the dialog, as in the PNG
function fitTiles() {
  const figs = [...$('tiles').children].filter((f, i) => report.tiles[i]);
  if (!figs.length) return;
  const box = figs[0].querySelector('.tile-img');
  const bw = box.clientWidth - 20, bh = box.clientHeight - 20;
  const k = Math.min(...figs.map((f) => { const c = f.querySelector('canvas'); return Math.min(bw / c.width, bh / c.height); }));
  for (const f of figs) { const c = f.querySelector('canvas'); c.style.width = `${c.width * k}px`; c.style.height = `${c.height * k}px`; }
}
window.addEventListener('resize', () => report && fitTiles());

async function openReport() {
  report = { ids: [...DEFAULT_TILES], tiles: [], jobs: [], frames: [],
    ctx: { cache: {}, close: $('view-close').checked, shot: $('shot').hidden ? null : $('shot'), frameFor: (w, h) => hiddenFrame(w, h) } };
  $('report-sub').textContent = `${report.ctx.shot ? 'Your screenshot' : 'The sample'}, worked out pixel by pixel with the reference engine. Close-up shows one part of the design, larger. Swap any tile.`;
  $('tiles').innerHTML = report.ids.map((id, i) => tileHtml(i, id)).join('');
  $('tiles').querySelectorAll('select').forEach((sel, i) => sel.addEventListener('change', () => { report.ids[i] = sel.value; drawTile(i); }));
  $('report').showModal();
  for (let i = 0; i < report.ids.length; i++) await drawTile(i);
}

function closeReport() {
  report?.frames.forEach((f) => f.remove());
  report = null;
}

async function reportCanvas() {
  if (!report || report.tiles.filter(Boolean).length < report.ids.length || $('tiles').querySelector('.working')) { toast('Still working out the tiles. One moment.'); return null; }
  return composite(report.tiles, { source: report.ctx.shot ? 'Your screenshot' : 'The Ridebell sample', close: report.ctx.close,
    checks: report.ctx.shot ? [] : [['text200', 'text at 200%'], ['spacing', 'text spacing'], ['reducedMotion', 'reduced motion'], ['dark', 'dark mode']].filter(([k]) => S.checks[k]).map(([, n]) => n) });
}

async function copyReport() {
  const c = await reportCanvas(); if (!c) return;
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    toast('Report copied. Paste it into a message or a doc.');
  } catch {
    downloadBlob(blob);
    toast("Your browser wouldn't let us copy an image, so it was downloaded instead.");
  }
}
function downloadBlob(blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'bad-day-lens-report.png';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function downloadReport() {
  const c = await reportCanvas(); if (!c) return;
  downloadBlob(await new Promise((r) => c.toBlob(r, 'image/png')));
}

// "Scroll for more" until the visitor scrolls the preview (scroll bars are hidden)
function updateCue() {
  let more;
  if ($('shot').hidden) { const w = $('sample').contentWindow; const d = w?.document?.documentElement; more = d && w.scrollY < 40 && d.scrollHeight > w.innerHeight + 40; }
  else { const sc = $('screen'); more = sc.scrollTop < 40 && sc.scrollHeight > sc.clientHeight + 40; }
  $('scroll-cue').classList.toggle('show', !!more);
}

// ------------------------------------------------------------ boot
buildPanel();
buildSituations();
$('sample').addEventListener('load', () => { applyChecks(); wireSample(); });
$('sample-orig').addEventListener('load', applyChecks);
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#check')) $('check').hidden = true; });
$('check').addEventListener('click', (e) => { if (e.target.id === 'check-close') closeCheck(); });
$('check').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCheck(); });
const fromHash = readHash(); if (fromHash) S = fromHash; else if (innerWidth < 900) S.device = 'mobile';
window.addEventListener('resize', layout);
$('peek').addEventListener('click', () => setPeek(!peeking));
window.addEventListener('keydown', (e) => { if ((e.key === 'p' || e.key === 'P') && !e.repeat && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) setPeek(true); });
window.addEventListener('keyup', (e) => { if (e.key === 'p' || e.key === 'P') setPeek(false); });
$('upload').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', (e) => { if (e.target.files[0]) loadImage(e.target.files[0]); e.target.value = ''; });
$('remove').addEventListener('click', removeImage);
$('share').addEventListener('click', openReport);
$('screen').addEventListener('scroll', updateCue, { passive: true });
$('active').addEventListener('click', (e) => {
  if (e.target.id === 'reset') { S = normalise({ device: S.device }); update(); }
  if (e.target.id === 'copy-link') copyLink();
});
$('report-close').addEventListener('click', () => $('report').close());
$('report').addEventListener('close', closeReport);
$('report-copy').addEventListener('click', copyReport);
$('report-png').addEventListener('click', downloadReport);
document.querySelectorAll('input[name=view]').forEach((el) => el.addEventListener('change', async () => {
  if (!report) return;
  report.ctx.close = $('view-close').checked; report.tiles = [];
  for (let i = 0; i < report.ids.length; i++) await drawTile(i);
}));
// drag and drop anywhere on the stage
const stageEl = $('stage');
stageEl.addEventListener('dragover', (e) => { e.preventDefault(); stageEl.classList.add('drop'); });
stageEl.addEventListener('dragleave', (e) => { if (e.target === stageEl) stageEl.classList.remove('drop'); });
stageEl.addEventListener('drop', (e) => { e.preventDefault(); stageEl.classList.remove('drop'); const f = [...(e.dataTransfer?.files || [])][0]; loadImage(f, 'dropped in'); });
// paste (Ctrl/Cmd + V)
window.addEventListener('paste', (e) => {
  const item = [...(e.clipboardData?.items || [])].find((i) => i.kind === 'file' && i.type.startsWith('image/'));
  if (!item) return toast("Your clipboard doesn't hold an image yet. Copy a screenshot, then paste.", 'error');
  e.preventDefault();
  loadImage(item.getAsFile(), 'pasted');
});
update();

window.__bdl = {
  ready: true,
  apply(next) { S = normalise(clone(next)); update(); },
  get: () => clone(S),
  setTime: (t) => { setTime(t); update(); },
  check: (selector) => { const el = $('sample').contentDocument.querySelector(selector); const r = el.getBoundingClientRect(); checkElement(el, { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); return $('check').innerText; },
  loadImage: (file) => loadImage(file),
  removeImage,
  scale: () => previewScale,
  // every situation: the report's trust labels must match the panel's chips
  trustAudit() {
    const keep = clone(S), bad = [];
    for (const sit of SITUATIONS) {
      S = normalise(settingsFor(sit, keep)); update();
      const rep = trustOf(sit, false, S).map((t) => t.label);
      for (const k of sit.keys) { const panel = $(`trust-${k}`)?.title; if (!rep.includes(panel)) bad.push(`${sit.id}: panel ${k} = ${panel}, report = ${rep.join('/')}`); }
    }
    S = keep; update();
    return bad;
  },
  openReport, reportCanvas, reportState: () => report && { ids: report.ids, done: report.tiles.filter(Boolean).length, working: $('tiles').querySelectorAll('.working').length },
};
