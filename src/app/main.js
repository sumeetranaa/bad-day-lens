// Bad Day Lens — the app shell. One settings object drives everything.

import { DEFAULTS, screenRoom, svgFilter, blurSigmaPx } from '../engine/core.js';
import * as engine from '../engine/core.js';
window.__bdlEngine = engine; // for tests and the curious
import { SETTINGS, TRUST, SCREENS, ROOMS, SURFACES, DEVICES, ACUITY, LOGMAR_MAX } from '../engine/methods.js';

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
  return `<span class="trust" title="${t.label}">${TRUST_ICON[t.shape]}${t.label}</span>`;
};
const cant = (key) => `<details class="cant"><summary>What this can't tell you</summary><p>${SETTINGS[key].cant}</p></details>`;
const seg = (name, options, full = true, extra = '') => `<div class="seg${full ? ' full' : ''}${extra}" role="radiogroup">${Object.entries(options).map(([v, o]) => `<span class="opt"><input type="radio" name="${name}" id="${name}-${v}" value="${v}"><label for="${name}-${v}">${o.name}</label></span>`).join('')}</div>`;
const list = (name, options) => `<div class="list" role="radiogroup">${options.map(([v, label, sub]) => `<span class="opt"><input type="radio" name="${name}" id="${name}-${v}" value="${v}"><label for="${name}-${v}">${label}${sub ? `<span class="sub">${sub}</span>` : ''}</label></span>`).join('')}</div>`;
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
    <section class="group" aria-labelledby="g-screen">
      <h2 id="g-screen">Screen</h2>
      <p class="why">What the display does to your design.</p>
      ${setting('screen', 'Screen', `${seg('screen', SCREENS)}
        <div class="range" style="margin-top:12px"><input type="range" id="brightness" min="0.2" max="1" step="0.05" aria-label="Brightness"><output id="brightness-out"></output></div>
        <p class="fact-note" id="brightness-note"></p>
        <div class="facts" id="facts"></div><p class="fact-note" id="fact-note"></p>`)}
    </section>
    <section class="group" aria-labelledby="g-room">
      <h2 id="g-room">Room</h2>
      <p class="why">The light that falls on the screen.</p>
      ${setting('room', 'Light', `${seg('light', ROOMS, true, ' grid3')}
        <div class="range" style="margin-top:12px"><input type="range" id="lux" min="0" max="5.3" step="0.01" aria-label="Light level in lux"><output id="lux-out"></output></div>
        <div style="margin-top:10px">${seg('surface', SURFACES)}</div>
        <div class="range" style="margin-top:12px"><span class="lbl">Warmth</span><input type="range" id="kelvin" min="2700" max="6500" step="100" aria-label="Screen warmth (night light), in kelvin"><output id="kelvin-out"></output></div>
        <div class="readout" aria-live="polite"><div class="big"><b id="ratio">∞ : 1</b><span>contrast on this screen right now</span></div>
        <div class="band" aria-hidden="true"><div class="fill" id="band-fill"></div><div class="mark" style="left:50%"></div></div>
        <small id="ratio-note"></small></div>`)}
    </section>
    <section class="group" aria-labelledby="g-eyes">
      <h2 id="g-eyes">Eyes</h2>
      <p class="why">How it arrives.</p>
      ${setting('cvd', 'Colour vision', `${list('cvd', CVD)}
        <div class="range" style="margin-top:8px" id="sev-row"><input type="range" id="severity" min="0.1" max="1" step="0.1" aria-label="Severity"><output id="severity-out"></output></div>`)}
      ${setting('sharpness', 'Sharpness', `${seg('acuity', ACUITY)}
        <div class="range" style="margin-top:10px"><input type="range" id="logmar" min="0" max="${LOGMAR_MAX}" step="0.05" aria-label="Acuity in logMAR"><output id="logmar-out"></output></div>
        <p class="fact-note" id="distance-note"></p>`)}
      ${setting('contrastSens', 'Contrast sensitivity', `<div class="range"><input type="range" id="contrast" min="0.3" max="1" step="0.05" aria-label="Contrast sensitivity"><output id="contrast-out"></output></div>`)}
      ${setting('hazy', 'Hazy lens', `<label class="toggle"><span>Blur, lower contrast and a slight yellowing together</span><input type="checkbox" class="switch" id="hazy" role="switch"></label>`)}
    </section>
    <section class="group" aria-labelledby="g-checks">
      <h2 id="g-checks">Checks</h2>
      <p class="why">Real rules, applied to the sample.</p>
      ${setting('checks', 'On the sample', `
        <label class="toggle"><span>Text at 200%</span><input type="checkbox" class="switch" id="text200" role="switch"></label>
        <label class="toggle"><span>Text spacing (WCAG 1.4.12)</span><input type="checkbox" class="switch" id="spacing" role="switch"></label>
        <label class="toggle"><span>Reduced motion</span><input type="checkbox" class="switch" id="reducedMotion" role="switch"></label>
        <label class="toggle"><span>Dark mode</span><input type="checkbox" class="switch" id="dark" role="switch"></label>`)}
    </section>`;
  $('device').innerHTML = Object.entries(DEVICES).map(([v, d]) => `<span class="opt"><input type="radio" name="device" id="device-${v}" value="${v}"><label for="device-${v}">${d.name}</label></span>`).join('');

  const on = (sel, ev, fn) => document.querySelectorAll(sel).forEach((el) => el.addEventListener(ev, () => { fn(el); update(); }));
  on('input[name=device]', 'change', (el) => (S.device = el.value));
  on('input[name=screen]', 'change', (el) => (S.screen.preset = el.value));
  on('#brightness', 'input', (el) => (S.screen.brightness = +el.value));
  on('input[name=light]', 'change', (el) => { S.room.light = el.value; S.room.lux = ROOMS[el.value].lux; });
  on('#lux', 'input', (el) => { const v = +el.value; S.room.lux = v < 0.05 ? 0 : Math.round(10 ** v); S.room.light = nearestRoom(S.room.lux); });
  on('input[name=surface]', 'change', (el) => (S.room.surface = el.value));
  on('#kelvin', 'input', (el) => (S.room.kelvin = +el.value));
  on('input[name=cvd]', 'change', (el) => (S.eyes.cvd = el.value));
  on('#severity', 'input', (el) => (S.eyes.severity = +el.value));
  on('input[name=acuity]', 'change', (el) => (S.eyes.logmar = ACUITY[el.value].logmar));
  on('#logmar', 'input', (el) => (S.eyes.logmar = +el.value));
  on('#contrast', 'input', (el) => (S.eyes.contrast = +el.value));
  on('#hazy', 'change', (el) => (S.eyes.hazy = el.checked));
  for (const k of ['text200', 'spacing', 'reducedMotion', 'dark']) on('#' + k, 'change', (el) => (S.checks[k] = el.checked));
}

const nearestRoom = (lux) => Object.entries(ROOMS).reduce((best, [k, r]) => (Math.abs(Math.log10(r.lux + 1) - Math.log10(lux + 1)) < Math.abs(Math.log10(ROOMS[best].lux + 1) - Math.log10(lux + 1)) ? k : best), 'asis');
const fmtLux = (l) => (l === 0 ? 'none added' : `${l.toLocaleString('en-IN')} lux`);

// ------------------------------------------------------------ sync UI ← S
function sync() {
  const check = (name, v) => document.querySelectorAll(`input[name=${name}]`).forEach((el) => (el.checked = el.value === v));
  check('device', S.device); check('screen', S.screen.preset); check('light', S.room.light); check('surface', S.room.surface); check('cvd', S.eyes.cvd);
  const acu = Object.entries(ACUITY).find(([, a]) => Math.abs(a.logmar - S.eyes.logmar) < 0.01);
  check('acuity', acu ? acu[0] : '');
  $('brightness-note').textContent = S.room.lux > 0 ? '' : 'Brightness only matters once there is light in the room: in the dark, eyes adapt to a dimmer screen.';
  $('brightness-note').hidden = S.room.lux > 0;
  $('brightness').value = S.screen.brightness; $('brightness-out').textContent = `${Math.round(S.screen.brightness * 100)}% bright`;
  $('lux').value = S.room.lux ? Math.log10(S.room.lux) : 0; $('lux-out').textContent = fmtLux(S.room.lux);
  $('kelvin').value = S.room.kelvin; $('kelvin-out').textContent = S.room.kelvin >= 6500 ? 'off' : `${S.room.kelvin} K`;
  $('severity').value = S.eyes.severity; $('severity-out').textContent = `severity ${S.eyes.severity.toFixed(1)}`;
  $('sev-row').hidden = !['protanomaly', 'deuteranomaly', 'tritanomaly'].includes(S.eyes.cvd);
  $('logmar').value = S.eyes.logmar; $('logmar-out').textContent = `logMAR ${S.eyes.logmar.toFixed(2)}`;
  $('contrast').value = S.eyes.contrast; $('contrast-out').textContent = S.eyes.contrast >= 1 ? 'typical' : `${Math.round(S.eyes.contrast * 100)}%`;
  $('hazy').checked = S.eyes.hazy;
  for (const k of ['text200', 'spacing', 'reducedMotion', 'dark']) $(k).checked = S.checks[k];

  const scr = SCREENS[S.screen.preset];
  $('facts').innerHTML = `<div class="fact"><b>${Math.round(scr.peakNits * S.screen.brightness)}</b><span>nits now</span></div><div class="fact"><b>${Number.isFinite(scr.contrast) ? scr.contrast + ':1' : 'ideal'}</b><span>native contrast</span></div><div class="fact"><b>${scr.gamut < 1 ? '≈' + Math.round(scr.gamut * 100) + '%' : 'full'}</b><span>sRGB coverage</span></div>`;
  $('fact-note').textContent = scr.note;
  const sr = screenRoom(S);
  const r = sr.contrastRatio;
  $('ratio').textContent = Number.isFinite(r) ? `${r < 10 ? r.toFixed(1) : Math.round(r)} : 1` : '∞ : 1';
  // band: log scale, 1:1 at the left, 5:1 in the middle, 25:1+ at the right
  const pos = Number.isFinite(r) ? Math.min(1, Math.max(0, Math.log(r) / Math.log(25))) : 1;
  $('band-fill').style.width = `${(pos * 100).toFixed(1)}%`;
  $('ratio-note').textContent = !Number.isFinite(r) ? 'No light added, so nothing washes the screen out.' : r >= 5 ? 'Above the usual 5 : 1 rule of thumb for comfortable reading.' : 'Below the usual 5 : 1 rule of thumb: expect squinting.';
  const dev = DEVICES[S.device];
  $('distance-note').textContent = `Assumes ${dev.distanceCm} cm from a ${dev.name.toLowerCase()} screen. Blur here: ${blurSigmaPx(S).toFixed(1)} px.`;
}

// ------------------------------------------------------------ preview
function layout() {
  const dev = DEVICES[S.device];
  const frame = $('device-frame');
  frame.className = `device ${S.device}`;
  const scr = $('screen');
  scr.style.width = `${dev.w}px`;
  scr.style.height = `${dev.h}px`;
  const pad = { desktop: [28, 44], tablet: [44, 44], mobile: [24, 24] }[S.device];
  const fw = dev.w + pad[0], fh = dev.h + pad[1];
  const stage = $('stage');
  const availW = stage.clientWidth - 48, availH = stage.clientHeight - 48 - 48;
  const s = Math.min(1, availW / fw, availH / fh);
  frame.style.transform = `scale(${s})`;
  previewScale = s;
  $('slot').style.width = `${fw * s}px`;
  $('slot').style.height = `${fh * s}px`;
}

function applyChecks() {
  const doc = $('sample').contentDocument;
  if (!doc || !doc.documentElement) return;
  const c = doc.documentElement.classList;
  c.toggle('bdl-text200', S.checks.text200);
  c.toggle('bdl-spacing', S.checks.spacing);
  c.toggle('bdl-reduced', S.checks.reducedMotion);
  c.toggle('bdl-dark', S.checks.dark);
}

function update() {
  layout();
  // blur sizes are chosen in device pixels: the preview's scale × the display's pixel ratio
  $('filters').innerHTML = svgFilter(S, 'bdl', { pxScale: previewScale * (window.devicePixelRatio || 1) });
  const target = $('shot').hidden ? $('sample') : $('shot');
  for (const el of [$('sample'), $('shot')]) el.classList.toggle('filtered', el === target && !peeking);
  applyChecks();
  sync();
  layout();
}

// ------------------------------------------------------------ peek
function setPeek(on) {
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
  img.onload = () => { img.hidden = false; $('sample').hidden = true; $('remove').hidden = false; document.body.classList.add('has-shot'); update(); };
  img.src = url;
}

function removeImage() {
  const img = $('shot');
  if (img.dataset.url) URL.revokeObjectURL(img.dataset.url);
  img.removeAttribute('src'); delete img.dataset.url;
  img.hidden = true; $('sample').hidden = false; $('remove').hidden = true;
  document.body.classList.remove('has-shot');
  update();
}

// ------------------------------------------------------------ boot
buildPanel();
$('sample').addEventListener('load', applyChecks);
window.addEventListener('resize', layout);
$('peek').addEventListener('click', () => setPeek(!peeking));
window.addEventListener('keydown', (e) => { if ((e.key === 'p' || e.key === 'P') && !e.repeat && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) setPeek(true); });
window.addEventListener('keyup', (e) => { if (e.key === 'p' || e.key === 'P') setPeek(false); });
$('upload').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', (e) => { if (e.target.files[0]) loadImage(e.target.files[0]); e.target.value = ''; });
$('remove').addEventListener('click', removeImage);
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
  apply(next) { S = Object.assign(clone(DEFAULTS), clone(next)); update(); },
  get: () => clone(S),
  loadImage: (file) => loadImage(file),
  removeImage,
  scale: () => previewScale,
};
