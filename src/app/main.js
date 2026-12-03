// Bad Day Lens — the app shell. One settings object drives everything.

import { DEFAULTS, screenRoom, svgFilter, blurSigmaPx } from '../engine/core.js';
import * as engine from '../engine/core.js';
window.__bdlEngine = engine; // for tests and the curious
import { trustFor } from '../engine/methods.js';
import { SETTINGS, TRUST, SCREENS, ROOMS, SURFACES, DEVICES, ACUITY, LOGMAR_MAX, DAY, LUX_MAX } from '../engine/methods.js';
import { PLANTED, DONE_WELL } from './planted.js';
import { rasterSample, toPixels, drawReport } from './report.js';
import { reportPdf } from './pdf.js';
import { audit, CONDITIONS, settingsForCondition, trustLabels } from './audit.js';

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
  return `<span class="trust quiet" id="trust-${key}" title="${t.label}">${TRUST_ICON[t.shape]}<span class="t">${t.label}</span></span>`;
};
const INFO_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6"/><path d="M8 7.2v4"/><circle cx="8" cy="4.9" r=".55" class="dot"/></svg>';
const info = (key, name) => `<button type="button" class="info" data-info="${key}" aria-label="About ${name}" aria-expanded="false">${INFO_ICON}</button>`;
const GROUP_NAME = { screen: 'Screen', light: 'Room light', surface: 'Screen surface', acuity: 'Sharpness', cvd: 'Colour vision', device: 'Device' };
const seg = (name, options, full = true, extra = '') => `<div class="seg${full ? ' full' : ''}${extra}" role="radiogroup" aria-label="${GROUP_NAME[name] || name}">${Object.entries(options).map(([v, o]) => `<span class="opt"><input type="radio" name="${name}" id="${name}-${v}" value="${v}"><label for="${name}-${v}">${o.name}</label></span>`).join('')}</div>`;
const list = (name, options) => `<div class="list" role="radiogroup" aria-label="${GROUP_NAME[name] || name}">${options.map(([v, label, sub]) => `<span class="opt"><input type="radio" name="${name}" id="${name}-${v}" value="${v}"><label for="${name}-${v}">${label}${sub ? `<span class="sub">${sub}</span>` : ''}</label></span>`).join('')}</div>`;
const group = (n, id, title, why, body) => `<section class="group" aria-labelledby="g-${id}"><header class="group-head"><span class="num" aria-hidden="true">${n}</span><div class="titles"><h2 id="g-${id}">${title}</h2><p class="why">${why}</p></div>${info('g-' + id, title)}</header>${body}</section>`;
// a setting: its name, an info button, and its trust label; `infoKey` when the info differs from the trust key
const setting = (key, name, body, infoKey = key) => `<div class="setting"><div class="setting-head"><span class="name">${name}</span>${key ? trustChip(key) : ''}</div>${body}</div>`;
const slider = (id, label, attrs) => `<div class="range"><span class="lbl">${label}</span><input type="range" id="${id}" ${attrs} aria-label="${label}"><output id="${id}-out"></output></div>`;
const toggle = (id, label) => `<div class="toggle"><label for="${id}">${label}</label><input type="checkbox" class="switch" id="${id}" role="switch"></div>`;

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
    ${group(1, 'screen', 'Screen', 'What the display does to your design.', `
      ${setting('screen', 'Type', seg('screen', SCREENS, true, ' grid3 wrap'))}
      <div class="setting sliders">
        ${slider('brightness', 'Brightness', 'min="0.2" max="1" step="0.05"')}
        ${slider('kelvin', 'Night light', 'min="2700" max="6500" step="100"')}
      </div>
    `)}
    ${group(2, 'room', 'Room', 'The light that falls on the screen.', `
      ${setting('day', 'Time of day', `<div class="day" id="day-wrap">
          <div class="day-row"><input type="range" id="time" min="6" max="22" step="0.25" aria-label="Time of day" aria-valuetext="Not set"><output id="time-out"></output></div>
          <svg class="arc" viewBox="0 0 300 70" aria-hidden="true"><path d="M10 64 Q150 -18 290 64" class="arc-path"/><line x1="0" y1="64" x2="300" y2="64" class="horizon"/><g id="sunmoon"><circle r="7" class="sun"/></g></svg>
          <p class="caption" id="day-caption"></p>
        </div>`)}
      ${setting('room', 'Light', `${seg('light', ROOMS, true, ' grid3')}
        <div class="range" style="margin-top:10px"><input type="range" id="lux" min="0" max="${Math.log10(LUX_MAX).toFixed(3)}" step="0.01" aria-label="Light level in lux"><output id="lux-out"></output></div>`)}
      ${setting(null, 'Surface', seg('surface', SURFACES), 'surface')}
    `)}
    ${group(3, 'eyes', 'Eyes', 'Who is looking, and how well they see.', `
      ${setting('cvd', 'Colour vision', `${list('cvd', CVD)}
        <div class="range" style="margin-top:8px" id="sev-row"><span class="lbl">Severity</span><input type="range" id="severity" min="0.1" max="1" step="0.1" aria-label="Severity"><output id="severity-out"></output></div>`)}
      ${setting('sharpness', 'Sharpness', `${seg('acuity', ACUITY)}
        <div class="range" style="margin-top:10px"><input type="range" id="logmar" min="0" max="${LOGMAR_MAX}" step="0.05" aria-label="Acuity in logMAR"><output id="logmar-out"></output></div>`)}
      ${setting('contrastSens', 'Contrast sensitivity', `<div class="range"><input type="range" id="contrast" min="0.3" max="1" step="0.05" aria-label="Contrast kept"><output id="contrast-out"></output></div>`)}
      ${setting('hazy', 'Hazy lens', `<label class="toggle"><span>Glare, blur and yellowing</span><input type="checkbox" class="switch" id="hazy" role="switch"></label>`)}
    `)}
    ${group(4, 'checks', 'Checks', 'Real rules, applied to the sample.', `
      ${setting('checks', 'On the sample', `
        ${toggle('text200', 'Text at 200%')}
        ${toggle('spacing', 'Text spacing')}
        ${toggle('reducedMotion', 'Reduced motion')}
        ${toggle('dark', 'Dark mode')}
        ${toggle('where', 'Show me where')}
        <ol class="planted" id="planted" hidden>${PLANTED.map((p) => `<li><b>${p.n}</b><span><strong>${p.title}.</strong> ${p.text}${p.axe ? '' : ' <em>An automated checker misses this one.</em>'}</span></li>`).join('')}<li class="well"><span>${DONE_WELL}</span></li></ol>
        <p class="fact-note" id="checks-note" hidden>Checks work on the sample only.</p>`)}
    `)}
    <div class="readout" aria-live="polite">
      <div class="ro-top"><span class="ro-lbl">Best contrast possible</span>${info('readout', 'best contrast possible')}<b id="ratio">21 : 1</b></div>
      <div class="meter" aria-hidden="true"><div class="zones"></div><span class="tick" id="band-mark"></span><span class="knob" id="band-fill"></span></div>
      <p class="ro-status" id="ratio-status"><i aria-hidden="true"></i><span id="ratio-note"></span></p>
    </div>`;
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
  $('brightness').value = S.screen.brightness; $('brightness-out').textContent = `${Math.round(S.screen.brightness * 100)}%`;
  $('lux').value = S.room.lux ? Math.log10(S.room.lux) : 0; $('lux-out').textContent = fmtLux(S.room.lux);
  $('kelvin').value = S.room.kelvin; $('kelvin-out').textContent = S.room.kelvin >= 6500 ? 'off' : `${S.room.kelvin} K`;
  $('severity').value = S.eyes.severity; $('severity-out').textContent = S.eyes.severity.toFixed(1);
  $('sev-row').hidden = !['protanomaly', 'deuteranomaly', 'tritanomaly'].includes(S.eyes.cvd);
  $('logmar').value = S.eyes.logmar; $('logmar-out').textContent = `logMAR ${S.eyes.logmar.toFixed(2)}`;
  $('contrast').value = S.eyes.contrast; $('contrast-out').textContent = S.eyes.contrast >= 1 ? 'typical' : `${Math.round(S.eyes.contrast * 100)}% kept`;
  $('hazy').checked = S.eyes.hazy;
  for (const k of ['text200', 'spacing', 'reducedMotion', 'dark', 'where']) { $(k).checked = !!S.checks[k]; $(k).disabled = !$('shot').hidden; }
  $('checks-note').hidden = $('shot').hidden;
  $('planted').hidden = !S.checks.where || !$('shot').hidden;
  syncDay();

  const ct = TRUST[trustFor('cvd', S)];
  $('trust-cvd').innerHTML = `${TRUST_ICON[ct.shape]}<span class="t">${ct.label}</span>`; $('trust-cvd').title = ct.label; 
  // One metric everywhere: the WCAG contrast formula on simulated colours
  // (the same one click-to-check uses). Black on white is the most any
  // colours can reach on this screen in this light.
  // light only: eye settings and night-light tint aren't part of this number
  // (a warm tint lowers white's luminance without losing real contrast)
  const sr = { ...clone(S), eyes: clone(DEFAULTS.eyes), room: { ...clone(S.room), kelvin: 6500 } };
  const r = ratio(engine.simulateColour([0, 0, 0], sr), engine.simulateColour([255, 255, 255], sr));
  $('ratio').textContent = `${r < 10 ? r.toFixed(1) : Math.round(r)} : 1`;
  // meter: log scale from 1 : 1 to 21 : 1; zones change at WCAG's 3 : 1 and 4.5 : 1
  const pos = (v) => Math.min(1, Math.max(0, Math.log(v) / Math.log(21)));
  $('band-fill').style.left = `${(pos(r) * 100).toFixed(1)}%`;
  $('band-mark').style.left = `${(pos(4.5) * 100).toFixed(1)}%`;
  const panelEl = document.querySelector('.panel > .readout');
  panelEl.style.setProperty('--z3', `${(pos(3) * 100).toFixed(1)}%`); panelEl.style.setProperty('--z45', `${(pos(4.5) * 100).toFixed(1)}%`);
  const lvl = r >= 4.5 ? 'good' : r >= 3 ? 'poor' : 'bad';
  $('ratio-status').dataset.level = lvl;
  $('ratio-note').textContent = r > 20.5 ? 'Full contrast. Nothing is washing the screen out.' : { good: 'Body text can still meet WCAG AA', poor: 'Only large text can meet WCAG AA', bad: 'No text can meet WCAG AA' }[lvl];
  lastRatio = r;
  paintRanges();
  if (openInfo) renderInfo(openInfo);
}

// sliders show their filled part through --p (0–100%)
function paintRanges() {
  for (const el of document.querySelectorAll('.panel input[type=range]')) {
    const lo = +el.min || 0, hi = +el.max || 100;
    el.style.setProperty('--p', `${(((+el.value - lo) / (hi - lo)) * 100).toFixed(1)}%`);
  }
}
document.addEventListener('input', (e) => { if (e.target.matches?.('.panel input[type=range]')) paintRanges(); });

// ------------------------------------------------------------ info pop-ups
// The panel stays short; the explanations live behind the ⓘ buttons.
let openInfo = null, infoReturn = null, lastRatio = 21;
const modelNote = (k) => (SETTINGS[k] ? `<details class="method"><summary>Method and limits</summary><h4>How it is worked out</h4><p>${SETTINGS[k].model}</p><h4>What it can't tell you</h4><p>${SETTINGS[k].cant}</p></details>` : '');
const fmtRatio = (v) => (!Number.isFinite(v) ? 'unlimited' : v >= 1000 ? 'over 1,000 : 1' : `${v < 10 ? v.toFixed(1) : Math.round(v)} : 1`);
const INFO = {
  'g-screen': () => section('Screen', '<p>What the display itself does to your design: how bright it gets, how deep its blacks are and how many colours it can show. Start here, then add light in Room.</p>', ['screen', 'brightness', 'kelvin']),
  screen: () => {
    const scr = SCREENS[S.screen.preset];
    return ['Type of screen', `<p><b>Standard screen:</b> a good-quality screen with no losses. <b>Budget screen:</b> lower contrast and about half the usual colour range, so colours look duller and closer together. <b>Screen outdoors:</b> a very bright phone-class screen, made to fight daylight.</p>
      <div class="facts"><div class="fact"><b>${Math.round(scr.peakNits * S.screen.brightness)}</b><span>nits now</span></div><div class="fact"><b>${Number.isFinite(scr.contrast) ? scr.contrast + ':1' : 'ideal'}</b><span>native contrast</span></div><div class="fact"><b>${scr.gamut < 1 ? '≈' + Math.round(scr.gamut * 100) + '%' : 'full'}</b><span>sRGB coverage</span></div></div>
      <p class="muted">${scr.note}</p>${modelNote('screen')}`];
  },
  brightness: () => ['Brightness', `<p>How bright the screen is set. On its own it changes little, because the preview is shown relative to white. Once light falls on the screen (Room), a dimmer screen is washed out sooner.</p>`],
  kelvin: () => ['Night light', '<p>A warm display setting, like Night Shift or Night Light. Everything turns orange-ish, so colours shift and blues fade. In a lit room it also costs a little contrast.</p>'],
  'g-room': () => section('Room', '<p>The light falling on the screen. Its reflection adds a veil of light to every pixel, so blacks turn grey and contrast drops. The brighter the room and the dimmer the screen, the worse it gets.</p>', ['day', 'room', 'surface']),
  day: () => ['Time of day', `<p>Drag to follow a typical day: light, screen brightness and night-light warmth change together, from dawn at the stop to bedtime in the dark. Moving any of those yourself takes you off the curve.</p>${modelNote('day')}`],
  room: () => ['Light', `<p>How much light falls on the screen, in lux: a dark room is about 1, indoor about ${ROOMS.indoor.lux}, overcast daylight about ${ROOMS.overcast.lux.toLocaleString('en-GB')}, daylight ${ROOMS.daylight.lux.toLocaleString('en-GB')} and direct sun about ${ROOMS.sun.lux.toLocaleString('en-GB')}. "As you are" adds nothing: your own room is already doing this.</p>${modelNote('room')}`],
  surface: () => ['Surface', '<p>How the screen\'s coating spreads reflected light. A matte screen scatters more of it over the whole picture than a glossy one. A glossy screen can mirror a lamp or the sun as a bright patch, which isn\'t modelled.</p>'],
  'g-eyes': () => section('Eyes', '<p>Who is looking. Everyone sees differently: each setting shows one typical case, not what any particular person sees. These are approximations, not a diagnostic or medical tool.</p>', ['cvd', 'sharpness', 'contrastSens', 'hazy']),
  cvd: () => ['Colour vision', `<p>Colours your design tells apart may look alike to someone else. The "weaker" types (with a severity slider) are the most common; "no red, green or blue cones" are rarer and stronger. Check that nothing relies on colour alone.</p>${modelNote('cvd')}`],
  sharpness: () => { const dev = DEVICES[S.device]; return ['Sharpness', `<p>How sharp the viewer's eyes are. 20/40 is mildly blurry, like tired eyes; 20/200 is very blurry. Small, thin and low-contrast text goes first.</p><p class="muted">Assumes ${S.eyes.distanceCm || dev.distanceCm} cm from a ${dev.name.toLowerCase()} screen. Blur here: ${blurSigmaPx(S).toFixed(1)} px.</p>${modelNote('sharpness')}`]; },
  contrastSens: () => ['Contrast sensitivity', `<p>Some eyes need more contrast to see an edge, even when sharpness is fine, for example with age or some eye conditions. Faint text, light borders and pale fills fade first. The slider is how much contrast is kept.</p>${modelNote('contrastSens')}`],
  hazy: () => ['Hazy lens', `<p>A clouded lens, as with a cataract: glare from bright areas, some blur, lower contrast and a slight yellowing, all together.</p>${modelNote('hazy')}`],
  'g-checks': () => section('Checks', '<p>Real rules applied to the sample\'s own code, not simulations, so they work on the sample only, not on a screenshot.</p><p>Tip: click any text in the preview to check its contrast, on a good day and with your settings.</p>', ['text200', 'spacing', 'reducedMotion', 'dark', 'where']),
  text200: () => ['Text at 200%', '<p>WCAG 1.4.4: text should still work when enlarged to 200%. Look for text that gets cut off, overlaps or makes the page scroll sideways.</p>'],
  spacing: () => ['Text spacing', '<p>WCAG 1.4.12: people may widen spacing to read more easily (line height 1.5, paragraph spacing 2×, letter spacing 0.12 em, word spacing 0.16 em). Look for text that gets cut off or overlaps.</p>'],
  reducedMotion: () => ['Reduced motion', '<p>What people who ask their device for less motion see. Animations should stop or calm down.</p>'],
  dark: () => ['Dark mode', '<p>The sample\'s own dark theme. Check that every text colour still has enough contrast on the dark background.</p>'],
  where: () => ['Show me where', '<p>Outlines the six weaknesses built into the sample on purpose, each with a numbered note in this panel.</p>'],
  readout: () => { const sr = screenRoom(S).contrastRatio; return ['Best contrast possible', `<p>The most contrast any two colours can have on this screen in this light: black text on white, by the WCAG formula. Your design's own colours can only have less.</p><p>WCAG AA asks <b>4.5 : 1</b> for body text and <b>3 : 1</b> for large text. The bar turns amber below 4.5 and red below 3.</p><p class="muted">Now ${fmtRatio(lastRatio)} by the WCAG formula; the screen's physical white-to-black ratio is ${fmtRatio(sr)}. WCAG's formula adds its own allowance for room light, so it reads lower. Eye settings and night-light tint are not included.</p>`]; },
};
// a section's note: its intro, then every setting in it, each under its own heading
function section(title, intro, keys) {
  return [title, intro + keys.map((k) => { const [t, b] = INFO[k](); return `<div class="info-part"><h4 class="part">${t}</h4>${b}</div>`; }).join('')];
}
function renderInfo(key) {
  const [title, body] = INFO[key]();
  $('info').innerHTML = `<div class="info-head"><h3>${title}</h3><button type="button" class="btn quiet icon" id="info-close" aria-label="Close"><svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg></button></div>${body}`;
}
function showInfo(btn) {
  const key = btn.dataset.info;
  if (openInfo === key) return closeInfo();
  closeInfo(false);
  openInfo = key; infoReturn = btn; btn.setAttribute('aria-expanded', 'true');
  renderInfo(key);
  $('info').hidden = false;
  placeInfo();
  $('info').focus({ preventScroll: true });
}
// keep the pop-up beside its button; close it once the button scrolls away
function placeInfo() {
  const pop = $('info'), btn = infoReturn;
  if (!btn) return;
  const r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
  const box = btn.closest('.panel')?.getBoundingClientRect();
  if (box && (r.bottom < box.top || r.top > box.bottom)) return closeInfo(false);
  const narrow = innerWidth < 900;
  const left = narrow ? Math.max(12, Math.min(innerWidth - w - 12, r.left - w / 2)) : Math.min(innerWidth - w - 12, r.right + 10);
  let top = narrow ? (r.bottom + 8 + h > innerHeight - 12 ? r.top - h - 8 : r.bottom + 8) : r.top - 12;
  top = Math.max(12, Math.min(top, innerHeight - h - 12));
  pop.style.left = `${left}px`; pop.style.top = `${top}px`;
}
function closeInfo(restore = true) {
  if (!openInfo) return;
  $('info').hidden = true;
  infoReturn?.setAttribute('aria-expanded', 'false');
  if (restore) infoReturn?.focus();
  openInfo = null; infoReturn = null;
}

// ------------------------------------------------------------ preview
function layout() {
  const dev = DEVICES[S.device];
  const frame = $('device-frame');
  frame.className = `device ${S.device}`;
  const scr = $('screen');
  const pad = { desktop: [28, 44], tablet: [44, 44], mobile: [24, 24] }[S.device];
  const stage = $('stage');
  const chrome = $('active-bar').offsetHeight + 14 + 48;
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
  syncActive();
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
  $('day-caption').textContent = t == null ? '' : dayAt(t).caption;
  $('day-caption').hidden = t == null;
  const p = ((t ?? 6) - 6) / 16; // 0..1 across the arc (hidden while not set)
  // point on the quadratic arc M10 64 Q150 -18 290 64
  const x = 10 + 280 * p, y = 64 - 164 * p * (1 - p);
  const night = t != null && (t < 6.75 || t > 19);
  $('sunmoon').setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  $('sunmoon').innerHTML = night ? '<path d="M3 -7a7 7 0 1 0 4 12.5 5.5 5.5 0 1 1 -4 -12.5Z" class="moon"/>' : '<circle r="7" class="sun"/>';
}

// ------------------------------------------------------------ address
// The address stays plain (just the site's own URL). Settings are never written
// to it. An older link that still carries settings (#s=...) opens with them,
// and the address is then cleaned.
const fromB64 = (b) => decodeURIComponent(escape(atob(b.replace(/-/g, '+').replace(/_/g, '/'))));
function writeHash() {
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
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
  // keyboard route to click-to-check: text in the sample becomes focusable here
  // (in the tool only); Enter or Space on it runs the check
  // One tab stop for all of them (roving tabindex): arrow keys move between texts.
  const texts = [...doc.querySelectorAll('.hi, h1, .updated, h2, .big, .gain, .steps b, .steps span:not(.live), .acc-label, .acc-val, .acc-gain, .cash span, .cash b, .next span, .next b, .fund b, .fund .meta, .chip, .amt b, .up, .down, .sum, .perf-val, .legend, .safe-sub, .fine, .badges li')];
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
    const el = e.target.closest('p, span, b, a, h1, h2, li, button, strong, text') || e.target;
    if (el && el.textContent.trim()) checkElement(el, e);
  });
  // keep the original layer scrolled with the condition layer
  const orig = $('sample-orig');
  doc.addEventListener('scroll', () => { orig.contentWindow?.scrollTo(0, $('sample').contentWindow.scrollY); updateCue(); }, { passive: true });
  updateCue();
}

// ------------------------------------------------------------ active filters
// Above the preview: every setting that differs from a good day, each with
// its own remove button, plus Reset. A good day shows no filters.
function activeFilters() {
  const d = DEFAULTS, f = [];
  const add = (label, clear) => f.push({ label, clear });
  if (S.screen.preset !== d.screen.preset) add(SCREENS[S.screen.preset].name, () => (S.screen.preset = d.screen.preset));
  if (S.screen.brightness !== 1) add(`${Math.round(S.screen.brightness * 100)}% brightness`, () => (S.screen.brightness = 1));
  if (S.room.time != null) add(`${dayAt(S.room.time).caption}`, () => { S.room = clone(d.room); S.screen.brightness = 1; });
  else {
    if (S.room.kelvin < 6500) add(`Night light ${S.room.kelvin} K`, () => (S.room.kelvin = 6500));
    if (S.room.lux > 0) add(`${ROOMS[S.room.light]?.name || 'Room light'} · ${fmtLux(S.room.lux)}`, () => { S.room.lux = 0; S.room.light = 'asis'; });
  }
  if (S.room.surface !== d.room.surface) add(`${SURFACES[S.room.surface].name} surface`, () => (S.room.surface = d.room.surface));
  if (S.eyes.cvd !== 'typical') add(`${CVD.find(([v]) => v === S.eyes.cvd)[1]}${['protanomaly', 'deuteranomaly', 'tritanomaly'].includes(S.eyes.cvd) ? ' ' + S.eyes.severity.toFixed(1) : ''}`, () => (S.eyes.cvd = 'typical'));
  if (S.eyes.logmar > 0) { const a = Object.entries(ACUITY).find(([, x]) => Math.abs(x.logmar - S.eyes.logmar) < 0.01); add(`Sharpness ${a && a[0] !== 'typical' ? a[0] : 'logMAR ' + S.eyes.logmar.toFixed(2)}`, () => (S.eyes.logmar = 0)); }
  if (S.eyes.contrast < 1) add(`${Math.round(S.eyes.contrast * 100)}% contrast kept`, () => (S.eyes.contrast = 1));
  if (S.eyes.hazy) add('Hazy lens', () => (S.eyes.hazy = false));
  if (S.eyes.distanceCm) add(`Viewed at ${S.eyes.distanceCm} cm`, () => (S.eyes.distanceCm = null));
  const ck = { text200: 'Text at 200%', spacing: 'Text spacing', reducedMotion: 'Reduced motion', dark: 'Dark mode', where: 'Show me where' };
  for (const [k, v] of Object.entries(ck)) if (S.checks[k]) add(v, () => (S.checks[k] = false));
  return f;
}
let shownFilters = [];
function syncActive() {
  shownFilters = activeFilters();
  $('active').innerHTML = shownFilters.length
    ? shownFilters.map((x, i) => `<span class="filter" role="listitem">${x.label}<button type="button" class="x" data-i="${i}" aria-label="Remove ${x.label}"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="m2.5 2.5 5 5m0-5-5 5"/></svg></button></span>`).join('')
    : '<span class="none" role="listitem">No filters on: the design on a good day</span>';
  $('reset').hidden = shownFilters.length < 2;
  fadeFilters();
}

// ------------------------------------------------------------ report
// A checklist of every kind of setting, worked out on your device (audit.js),
// shown as a preview of the exact image you download.
let report = null;
function hiddenFrame(w, h) {
  return new Promise((resolve) => {
    const f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    f.style.cssText = `position:fixed;left:-20000px;top:0;width:${w}px;height:${h}px;border:0;visibility:hidden`;
    f.onload = () => f.contentDocument.fonts.ready.then(() => resolve(f));
    f.src = $('sample').src;
    document.body.appendChild(f);
    report.frames.push(f);
  });
}

async function openReport() {
  const job = Symbol('report');
  report = { job, frames: [], canvas: null, rows: null };
  $('report-preview').innerHTML = '<p class="busy">Checking the design under every condition…</p>';
  $('report-png').disabled = true;
  $('report').showModal();
  await new Promise((r) => setTimeout(r, 40)); // let the dialog paint first
  try {
    const dev = DEVICES[S.device], shot = $('shot').hidden ? null : $('shot');
    let result, thumb;
    if (shot) {
      const k = Math.min(1, 1600 / shot.naturalWidth);
      const w = Math.round(shot.naturalWidth * k), h = Math.round(shot.naturalHeight * k);
      const px = toPixels(shot, w, h, w);
      result = await audit({ device: S.device, pixels: px });
      thumb = shot;
    } else {
      const frame = await hiddenFrame(dev.w, dev.h);
      result = await audit({ device: S.device, frame });
      frame.contentDocument.documentElement.classList.add('bdl-reduced');
      thumb = await rasterSample(frame.contentWindow, dev.w, dev.h);
    }
    if (report?.job !== job) return;
    report.rows = result.rows;
    report.canvas = drawReport({
      rows: result.rows, device: S.device, distanceCm: dev.distanceCm, thumb,
      source: shot ? 'Your screenshot' : 'The Sprigwell sample',
      checksNote: shot ? 'Colours in a screenshot are estimated from its main colours, with the most common taken as the background and the smallest text assumed to be 12 px.' : '',
    });
    report.canvas.setAttribute('role', 'img');
    report.canvas.setAttribute('aria-label', `Report: ${result.rows.filter((r) => r.rating !== 'na').map((r) => `${r.name}, ${r.rating}`).join('; ')}`);
    $('report-preview').replaceChildren(report.canvas);
    $('report-png').disabled = false;
  } catch (err) {
    console.warn(err);
    if (report?.job === job) $('report-preview').innerHTML = "<p class=\"busy\">The report couldn't be made in this browser.</p>";
  }
}

function closeReport() {
  report?.frames.forEach((f) => f.remove());
  report = null;
}
const reportCanvas = async () => report?.canvas || null;
function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function downloadReport() {
  const c = await reportCanvas(); if (!c) return;
  downloadBlob(await reportPdf(c), 'bad-day-lens-report.pdf');
  toast('Report downloaded as a PDF. It was made on your device.');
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
$('sample').addEventListener('load', () => { applyChecks(); wireSample(); });
$('sample-orig').addEventListener('load', applyChecks);
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#check')) $('check').hidden = true; });
$('check').addEventListener('click', (e) => { if (e.target.id === 'check-close') closeCheck(); });
$('check').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCheck(); });
const fromHash = readHash(); if (fromHash) S = fromHash; else if (innerWidth < 900) S.device = 'mobile';
window.addEventListener('resize', layout);
$('peek').addEventListener('click', () => setPeek(!peeking));
// info buttons: one pop-up at a time; Escape, Close or a click elsewhere closes it
document.addEventListener('click', (e) => {
  const b = e.target.closest('.info');
  if (b) { e.preventDefault(); showInfo(b); return; }
  if (e.target.closest('#info-close')) return closeInfo();
  if (openInfo && !e.target.closest('#info')) closeInfo(false);
});
$('info').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeInfo(); });
$('panel').addEventListener('scroll', () => { if (openInfo) placeInfo(); }, { passive: true });
addEventListener('resize', () => { if (openInfo) placeInfo(); });
$('upload').addEventListener('click', () => $('file').click());
// a soft fade on whichever end of the filter row has more pills hidden
function fadeFilters() {
  const f = $('active');
  f.classList.toggle('more-right', f.scrollLeft + f.clientWidth < f.scrollWidth - 2);
  f.classList.toggle('more-left', f.scrollLeft > 2);
}
$('active').addEventListener('scroll', fadeFilters, { passive: true });
// Clear all sits outside the scrolling row, so it never scrolls away
$('reset').addEventListener('click', () => { S = normalise({ device: S.device }); update(); $('peek').focus(); });
// a mouse wheel over the pills scrolls them sideways
$('active').addEventListener('wheel', (e) => {
  const f = $('active');
  if (f.scrollWidth <= f.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  e.preventDefault();
  f.scrollLeft += e.deltaY;
}, { passive: false });
addEventListener('resize', fadeFilters);
$('file').addEventListener('change', (e) => { if (e.target.files[0]) loadImage(e.target.files[0]); e.target.value = ''; });
$('remove').addEventListener('click', removeImage);
$('share').addEventListener('click', openReport);
$('screen').addEventListener('scroll', updateCue, { passive: true });
$('active').addEventListener('click', (e) => {
  const b = e.target.closest('.x'); if (!b) return;
  const i = +b.dataset.i;
  shownFilters[i]?.clear(); S = normalise(S); update();
  // keep keyboard focus in the list after a filter goes
  ($('active').querySelectorAll('.x')[Math.min(i, shownFilters.length - 1)] || $('peek')).focus();
});

$('report-close').addEventListener('click', () => $('report').close());
$('report').addEventListener('close', closeReport);
$('report-png').addEventListener('click', downloadReport);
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
  // every report condition: its trust labels must match the panel's chips
  trustAudit() {
    const keep = clone(S), bad = [];
    for (const c of CONDITIONS) {
      if (c.check) continue;
      S = normalise(settingsForCondition(c, keep.device)); update();
      const rep = trustLabels(c, S.device).map((t) => t.label);
      for (const k of c.keys) { const panel = $(`trust-${k}`)?.title; if (!rep.includes(panel)) bad.push(`${c.id}: panel ${k} = ${panel}, report = ${rep.join('/')}`); }
    }
    S = keep; update();
    return bad;
  },
  openReport, reportCanvas, reportPdf: async () => { const c = await reportCanvas(); if (!c) return null; const b = await reportPdf(c); const t = new TextDecoder('latin1').decode(await b.arrayBuffer()); return { size: b.size, head: t.slice(0, 8), pages: (t.match(/\/Type \/Page\b/g) || []).length, eof: t.trimEnd().endsWith('%%EOF') }; }, reportState: () => report && { done: !!report.canvas, rows: report.rows && report.rows.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment })) },
};
