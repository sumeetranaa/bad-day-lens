// Property tests on the reference engine (brief, section 5).
import { DEFAULTS, simulate, simulateColour, screenRoom, buildPlan, kelvinToXy, pxPerDegree, blurSigmaPx } from '../src/engine/core.js';
import { ROOMS, SCREENS, SURFACES, SETTINGS, BLUR_K, BLUR_CRITERION } from '../src/engine/methods.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const results = [];
const check = (name, pass, detail = {}) => results.push({ name, pass, ...detail });
let seed = 42; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const W = 48, H = 32;
const img = new Uint8ClampedArray(W * H * 4).map((_, i) => (i % 4 === 3 ? 255 : Math.floor(rnd() * 256)));
const lumaOf = (r, g, b) => [r, g, b].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);

// 1. neutral settings: output equals input within 1/255
{ const out = simulate(img, W, H, clone(DEFAULTS)); let worst = 0; for (let i = 0; i < out.length; i++) worst = Math.max(worst, Math.abs(out[i] - img[i])); check('neutral-identity', worst <= 1, { maxDiff: worst }); }

// 2. neutral greys stay neutral under every colour vision model
const CVDS = ['protanomaly', 'deuteranomaly', 'tritanomaly', 'protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'];
const greys = new Uint8ClampedArray(256 * 4).map((_, i) => (i % 4 === 3 ? 255 : Math.floor(i / 4)));
for (const cvd of CVDS) for (const sev of [0.3, 1]) {
  const s = clone(DEFAULTS); s.eyes.cvd = cvd; s.eyes.severity = sev;
  const out = simulate(greys, 256, 1, s); let worst = 0;
  for (let i = 0; i < 256; i++) worst = Math.max(worst, Math.abs(out[i * 4] - out[i * 4 + 1]), Math.abs(out[i * 4 + 1] - out[i * 4 + 2]));
  check(`grey-neutral:${cvd}@${sev}`, worst <= 1, { maxChannelSpread: worst });
}

// 3. achromatopsia: R = G = B for every pixel
{ const s = clone(DEFAULTS); s.eyes.cvd = 'achromatopsia'; const out = simulate(img, W, H, s); let worst = 0;
  for (let i = 0; i < out.length; i += 4) worst = Math.max(worst, Math.abs(out[i] - out[i + 1]), Math.abs(out[i + 1] - out[i + 2]));
  check('achromatopsia-rgb-equal', worst === 0, { maxChannelSpread: worst }); }

// 4. luminance is monotonic on a grey ramp at many settings (darker in → never brighter out)
const settingsGrid = [];
for (const preset of Object.keys(SCREENS)) for (const light of Object.keys(ROOMS)) for (const cvd of ['typical', ...CVDS]) {
  const s = clone(DEFAULTS); s.screen.preset = preset; s.room.light = light; s.room.lux = ROOMS[light].lux; s.eyes.cvd = cvd; s.eyes.severity = 0.8; settingsGrid.push(s);
}
for (const k of [6500, 3400]) for (const c of [1, 0.5]) { const s = clone(DEFAULTS); s.room.kelvin = k; s.eyes.contrast = c; s.room.lux = 20000; settingsGrid.push(s); }
{ const s = clone(DEFAULTS); s.eyes.hazy = true; settingsGrid.push(s); }
let monoFails = 0;
for (const s of settingsGrid) {
  const out = simulate(greys, 256, 1, s);
  let prev = -1;
  for (let i = 0; i < 256; i++) { const L = lumaOf(out[i * 4], out[i * 4 + 1], out[i * 4 + 2]); if (L < prev - 1e-4) { monoFails++; break; } prev = Math.max(prev, L); }
}
check('luminance-monotonic', monoFails === 0, { settingsTested: settingsGrid.length, failures: monoFails });

// 5. readout equals the formula for several lux and screen combinations
let readWorst = 0;
for (const preset of Object.keys(SCREENS)) for (const surface of Object.keys(SURFACES)) for (const lux of [1, 300, 2000, 20000, 100000]) for (const br of [0.5, 1]) {
  const s = clone(DEFAULTS); s.screen.preset = preset; s.screen.brightness = br; s.room.surface = surface; s.room.lux = lux;
  const scr = SCREENS[preset]; const Wn = scr.peakNits * br; const b = Number.isFinite(scr.contrast) ? 1 / scr.contrast : 0; const La = (lux * SURFACES[surface].rho) / Math.PI;
  const expected = (Wn + La) / (Wn * b + La);
  readWorst = Math.max(readWorst, Math.abs(screenRoom(s).contrastRatio - expected) / expected);
}
check('readout-equals-formula', readWorst < 1e-12, { maxRelativeError: readWorst });

// 6. warmth: Kang (2002) chromaticity matches colour-science's CCT_to_xy_Kang2002
const KANG = { 2700: [0.45931395, 0.41066025], 3400: [0.41101159, 0.39364244], 4500: [0.36071018, 0.36349393], 6500: [0.31349411, 0.32366254] };
let kWorst = 0; for (const [T, xy] of Object.entries(KANG)) { const ours = kelvinToXy(+T); kWorst = Math.max(kWorst, Math.abs(ours[0] - xy[0]), Math.abs(ours[1] - xy[1])); }
check('kang2002-vs-colour-science', kWorst < 1e-6, { maxAbsError: kWorst });

// 7. determinism: same settings and image give the same bytes twice
{ const s = clone(DEFAULTS); s.eyes.cvd = 'tritanopia'; s.eyes.hazy = true; s.room.lux = 20000; s.room.kelvin = 4000;
  const a = simulate(img, W, H, s), b = simulate(img, W, H, s); check('determinism', a.every((v, i) => v === b[i])); }

// 8. the plan follows light order: SCREEN → ROOM → EYES
{ const s = clone(DEFAULTS); s.screen.preset = 'budget'; s.room.lux = 20000; s.room.kelvin = 3400; s.eyes.hazy = true; s.eyes.cvd = 'deuteranomaly';
  const labels = buildPlan(s).ops.map((o) => o.label.replace(/ \d+ K$/, '').replace(/ \(.*\)$/, ''));
  const want = ['screen gamut', 'warmth', 'screen + room', 'veiling glare', 'acuity blur', 'contrast sensitivity', 'lens yellowing'];
  check('light-order', labels.slice(0, 7).join(',') === want.join(',') && labels.length === 9 && labels[8] === 'display brightness', { ops: labels.join(',') }); }

// 9. night-light warmth tints only what the screen emits: the reflected room
//    light (seen on a black pixel) stays neutral grey
{ const s = clone(DEFAULTS); s.room.lux = 20000; s.room.kelvin = 3000;
  const k = simulateColour([0, 0, 0], s);
  check('warmth-leaves-veil-neutral', Math.abs(k[0] - k[1]) < 1e-9 && Math.abs(k[1] - k[2]) < 1e-9 && k[0] > 0.05, { black: k }); }

// 10. the words match the code: every operation the plan can run is named in
//     the model text of the setting that drives it, and no copy claims a
//     modelled effect is missing
{ const words = { 'screen gamut': ['screen', 'gamut'], warmth: ['screen', 'warmth'], 'screen + room': ['room', 'reflected'],
    'veiling glare': ['hazy', 'glare'], 'acuity blur': ['sharpness', 'blur'], 'contrast sensitivity': ['contrastSens', 'local'],
    'lens yellowing': ['hazy', 'yellowing'] };
  const s = clone(DEFAULTS); s.screen.preset = 'budget'; s.room.lux = 20000; s.room.kelvin = 3400; s.eyes.hazy = true; s.eyes.contrast = 0.7;
  const misses = [];
  for (const o of buildPlan(s).ops) {
    const key = Object.keys(words).find((k) => o.label.startsWith(k)); if (!key) continue;
    const [setting, word] = words[key];
    if (!SETTINGS[setting].model.toLowerCase().includes(word)) misses.push(`${key} not described in SETTINGS.${setting}.model`);
  }
  for (const [k, v] of Object.entries(SETTINGS)) if (/not modell?ed yet/i.test(v.cant + v.model)) misses.push(`SETTINGS.${k} says something is not modelled yet`);
  check('methods-text-matches-plan', misses.length === 0, { misses }); }

// 11. implementation check only (it re-evaluates the stated derivation; it does
//     not validate the 10% criterion against vision): at every acuity, a letter at the acuity limit (strokes one
//     MAR wide) keeps exactly 10% of its detail contrast once the viewer's own
//     typical blur is added
{ const worst = [0.1, 0.3, 0.5, 1, 1.5].map((lm) => {
    const s = clone(DEFAULTS); s.eyes.logmar = lm;
    const m = 10 ** lm, ppd = pxPerDegree(s);
    const simArcmin = (blurSigmaPx(s) / ppd) * 60, eyeArcmin = BLUR_K * 1;
    const total = Math.hypot(simArcmin, eyeArcmin), f = 1 / (2 * m);
    return Math.abs(Math.exp(-2 * Math.PI ** 2 * total ** 2 * f ** 2) - BLUR_CRITERION);
  }).reduce((a, b) => Math.max(a, b));
  check('blur-implements-stated-derivation', worst < 1e-9, { worst }); }

const pass = results.every((r) => r.pass);
console.log(JSON.stringify({ test: 'properties', pass, results }, null, 1));
process.exit(pass ? 0 : 1);
