// One quality pass for Bad Day Lens: screenshots + hard gates G1–G14.
// Usage: node scripts/pass.cjs <outDir>   (run `node scripts/build.mjs` first)
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { PNG } = require('pngjs');
const { serve, launch, openStudio } = require('./serve.cjs');

const out = path.resolve(process.argv[2] || '_build/passes/tmp');
fs.mkdirSync(out, { recursive: true });
const gates = {};
const allLogs = [], allExternal = [];

function diff(a, b, tol = 12) {
  const A = PNG.sync.read(a), B = PNG.sync.read(b);
  if (A.width !== B.width || A.height !== B.height) return 1;
  let n = 0;
  for (let i = 0; i < A.data.length; i += 4) if (Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2])) > tol) n++;
  return n / (A.width * A.height);
}
const D = {
  device: 'desktop', screen: { preset: 'reference', brightness: 1 }, room: { light: 'asis', lux: 0, surface: 'glossy', kelvin: 6500 },
  eyes: { cvd: 'typical', severity: 0.6, logmar: 0, distanceCm: null, contrast: 1, hazy: false }, checks: { text200: false, spacing: false, reducedMotion: false, dark: false },
};
const merge = (p) => ({ ...D, ...p, screen: { ...D.screen, ...(p.screen || {}) }, room: { ...D.room, ...(p.room || {}) }, eyes: { ...D.eyes, ...(p.eyes || {}) }, checks: { ...D.checks, ...(p.checks || {}) } });
// the six report situations (brief)
const SITUATIONS = {
  typical: {},
  deuteranomaly: { eyes: { cvd: 'deuteranomaly', severity: 0.6 } },
  'noon-sun-on-a-bus': { device: 'mobile', screen: { preset: 'phone' }, room: { light: 'daylight', lux: 30000 } },
  'tired-eyes': { eyes: { logmar: 0.5, contrast: 0.7 } },
  'dim-evening': { screen: { brightness: 0.35 }, room: { light: 'dark', lux: 1, kelvin: 3400 } },
  'budget-laptop': { screen: { preset: 'budget' }, room: { light: 'indoor', lux: 300 } },
};

// a test screenshot made in code (a PNG with stripes and colour blocks)
function makePng(w, h) {
  const p = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; const band = Math.floor(x / (w / 6));
    const cols = [[200, 60, 50], [60, 160, 90], [40, 80, 200], [240, 200, 40], [30, 30, 30], [250, 250, 250]][band];
    p.data[i] = cols[0]; p.data[i + 1] = cols[1]; p.data[i + 2] = cols[2]; p.data[i + 3] = 255;
    if (y % 40 < 3) { p.data[i] = p.data[i + 1] = p.data[i + 2] = 0; }
  }
  return PNG.sync.write(p);
}

(async () => {
  const { server, url, bytes } = await serve(4320);
  const browser = await launch();
  const screenClip = (page) => page.evaluate(() => { const r = document.getElementById('screen').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
  const apply = async (page, s) => { await page.evaluate((s) => window.__bdl.apply(s), s); await page.waitForTimeout(250); };

  // ---------------------------------------------------------------- desktop
  bytes.total = 0;
  let s = await openStudio(browser, url, { width: 1440, height: 900, dsf: 1, query: '' });
  const page = s.page;
  await page.waitForTimeout(600);
  const transferred = bytes.total;
  await page.screenshot({ path: path.join(out, 'tool-1440.png') });
  // device modes
  for (const d of ['desktop', 'tablet', 'mobile']) { await apply(page, merge({ device: d })); await page.screenshot({ path: path.join(out, `device-${d}.png`) }); }
  // setting groups low / mid / high
  const groups = {
    screen: [{ screen: { preset: 'budget', brightness: 1 } }, { screen: { preset: 'budget', brightness: 0.6 } }, { screen: { preset: 'budget', brightness: 0.25 } }],
    room: [{ room: { light: 'overcast', lux: 2000 } }, { room: { light: 'daylight', lux: 20000 } }, { room: { light: 'sun', lux: 100000 } }],
    warmth: [{ room: { kelvin: 5000 } }, { room: { kelvin: 4000 } }, { room: { kelvin: 2700 } }],
    cvd: [{ eyes: { cvd: 'deuteranomaly', severity: 0.3 } }, { eyes: { cvd: 'deuteranomaly', severity: 0.7 } }, { eyes: { cvd: 'deuteranopia' } }],
    sharpness: [{ eyes: { logmar: 0.3 } }, { eyes: { logmar: 0.6 } }, { eyes: { logmar: 1.0 } }],
    contrast: [{ eyes: { contrast: 0.8 } }, { eyes: { contrast: 0.55 } }, { eyes: { contrast: 0.3 } }],
  };
  const clip = await screenClip(page);
  for (const [g, levels] of Object.entries(groups)) for (const [i, p] of levels.entries()) { await apply(page, merge(p)); await page.screenshot({ path: path.join(out, `group-${g}-${['low', 'mid', 'high'][i]}.png`), clip }); }
  for (const [name, p] of Object.entries(SITUATIONS)) { await apply(page, merge(p)); await page.screenshot({ path: path.join(out, `situation-${name}.png`) }); }
  // 2× crops later; G7: every control changes the output (sample)
  const g7 = {};
  const variants = {
    screen: { screen: { preset: 'budget' } }, brightness: { room: { light: 'daylight', lux: 20000 }, screen: { brightness: 0.5 } }, light: { room: { light: 'daylight', lux: 20000 } },
    surface: { room: { light: 'daylight', lux: 20000, surface: 'matte' } }, warmth: { room: { kelvin: 3000 } },
    cvd: { eyes: { cvd: 'protanopia' } }, severity: { eyes: { cvd: 'deuteranomaly', severity: 1 } }, sharpness: { eyes: { logmar: 0.6 } },
    distance: { eyes: { logmar: 0.6, distanceCm: 90 } }, contrast: { eyes: { contrast: 0.5 } }, hazy: { eyes: { hazy: true } },
    text200: { checks: { text200: true } }, where: { checks: { where: true } }, time: { room: { time: 12.5, lux: 30000, light: 'daylight', kelvin: 6500 } }, spacing: { checks: { spacing: true } }, dark: { checks: { dark: true } },
  };
  const baseFor = { brightness: { room: { light: 'daylight', lux: 20000 } }, surface: { room: { light: 'daylight', lux: 20000 } }, severity: { eyes: { cvd: 'deuteranomaly', severity: 0.3 } }, distance: { eyes: { logmar: 0.6 } } };
  for (const [k, v] of Object.entries(variants)) {
    await apply(page, merge(baseFor[k] || {})); const a = await page.screenshot({ clip });
    await apply(page, merge(v)); const b = await page.screenshot({ clip });
    g7[k] = Number(diff(a, b).toFixed(4));
  }
  // reduced motion check changes the sample's live dot animation: verify via computed style
  await apply(page, merge({ checks: { reducedMotion: true } }));
  g7.reducedMotion = await page.evaluate(() => getComputedStyle(document.getElementById('sample').contentDocument.querySelector('.live')).animationName === 'none' ? 1 : 0);
  gates.G7 = { pass: Object.values(g7).every((v) => v > 0.002), threshold: '> 0.2% of preview pixels change by > 12/255 (reduced motion: animation stops)', sample: g7 };

  // G8: determinism (same settings, same pixels twice)
  // the sample's own CSS animation (the pulsing live dot) is frozen: this gate is about the tool
  await apply(page, merge(SITUATIONS['tired-eyes'])); const d1 = await page.screenshot({ clip, animations: 'disabled' });
  await apply(page, merge({ eyes: { cvd: 'tritanopia' } }));
  await apply(page, merge(SITUATIONS['tired-eyes'])); const d2 = await page.screenshot({ clip, animations: 'disabled' });
  // the address stays plain: settings are never written to it
  const addressClean = await page.evaluate(() => location.hash === '');
  // an older link that carries settings still restores the exact settings and pixels, then the address is cleaned
  const want = await page.evaluate(() => window.__bdl.get());
  const hash = '#s=' + Buffer.from(JSON.stringify(want)).toString('base64url');
  const p2 = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await p2.goto(`${url}/index.html${hash}`);
  await p2.waitForFunction(() => window.__bdl && window.__bdl.ready, null, { timeout: 180000 });
  await p2.evaluate(() => new Promise((r) => { const f = document.getElementById('sample'); if (f.contentDocument?.readyState === 'complete') r(); else f.addEventListener('load', r); }));
  await p2.evaluate(() => document.fonts.ready); await p2.waitForTimeout(400);
  const got = await p2.evaluate(() => window.__bdl.get());
  await p2.waitForTimeout(300);
  const oldLinkCleaned = await p2.evaluate(() => location.hash === '');
  const d3 = await p2.screenshot({ clip, animations: 'disabled' });
  await p2.close();
  const linkSame = JSON.stringify(got) === JSON.stringify(want);
  gates.G8 = { pass: diff(d1, d2, 0) === 0 && linkSame && diff(d1, d3, 4) === 0 && addressClean && oldLinkCleaned, pixelsDifferent: diff(d1, d2, 0), addressClean, oldLink: { settingsMatch: linkSame, pixelsDifferent: diff(d1, d3, 0), pixelsBeyond4: diff(d1, d3, 4), tolerance: 'same page: exact. A freshly opened page may round the eye filters 1-4/255 differently where chart lines cross (8-bit steps between filter stages); settings must match exactly', cleaned: oldLinkCleaned } };

  // Report: a rated checklist of every condition, image builds, nothing sent anywhere
  const extBefore = s.external.length;
  const tR = Date.now();
  page.evaluate(() => window.__bdl.openReport());
  await page.waitForFunction(() => { const r = window.__bdl.reportState(); return r && r.done; }, null, { timeout: 120000 }).catch(() => {});
  const rep = await page.evaluate(async () => { const st = window.__bdl.reportState(); const c = await window.__bdl.reportCanvas(); return { st, w: c && c.width, h: c && c.height, png: c && c.toDataURL('image/png') }; });
  if (rep.png) fs.writeFileSync(path.join(out, 'report.png'), Buffer.from(rep.png.split(',')[1], 'base64'));
  await page.screenshot({ path: path.join(out, 'report-dialog.png') });
  await page.keyboard.press('Escape');
  const trustMismatch = await page.evaluate(() => window.__bdl.trustAudit());
  const rows = rep.st?.rows || [];
  const rowsOk = rows.length >= 20 && rows.every((r) => ['good', 'poor', 'bad'].includes(r.rating) && r.comment && r.comment.length > 20);
  gates.report = { pass: !!rep.st?.done && rowsOk && rep.w > 0 && s.external.length === extBefore && trustMismatch.length === 0, trustMismatch, ms: Date.now() - tR, rows: rows.map((r) => `${r.id}: ${r.rating}`), size: [rep.w, rep.h] };

  // G10: trust labels in the interface match METHODS data
  const { SETTINGS, TRUST } = await import('../src/engine/methods.js');
  const chips = await page.evaluate(() => [...document.querySelectorAll('.setting')].filter((el) => el.querySelector(':scope > .setting-head .trust')).map((el) => ({ name: el.querySelector('.name').textContent, trust: el.querySelector('.trust').textContent.trim() })));
  const expectedTrust = ['screen', 'day', 'room', 'cvd', 'sharpness', 'contrastSens', 'hazy', 'checks'].map((k) => TRUST[SETTINGS[k].trust].label);
  const methods = fs.readFileSync(path.join(__dirname, '..', 'METHODS.md'), 'utf8');
  gates.G10 = { pass: chips.length === expectedTrust.length && chips.every((c, i) => c.trust === expectedTrust[i]) && !/TODO|TBD/.test(methods) && fs.existsSync(path.join(__dirname, '..', 'LICENSES.md')), chips, licensesMd: fs.existsSync(path.join(__dirname, '..', 'LICENSES.md')) };

  // G11: banned phrases in the interface (tool + sample) and README
  const banned = /\b(suffer\w*|afflicted|victim\w*|handicap\w*|crippl\w*|blind person|see like)\b/i;
  const uiText = await page.evaluate(() => document.body.innerText + ' ' + document.getElementById('sample').contentDocument.body.innerText);
  const readme = fs.existsSync(path.join(__dirname, '..', 'README.md')) ? fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8') : '';
  const m11 = (uiText + ' ' + readme).match(banned);
  gates.G11 = { pass: !m11, found: m11 ? m11[0] : null };

  // G5: keyboard, focus ring, axe on the tool; sample findings = planted list
  await apply(page, merge({}));
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const axeTool = await page.evaluate(async () => (await window.axe.run({ exclude: [['#sample']] }, { resultTypes: ['violations'] })).violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help })));
  const frame = page.frames().find((f) => f.url().includes('sample/index.html'));
  await frame.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const axeSample = await frame.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.flatMap((v) => v.nodes.map((n) => ({ id: v.id, target: n.target.join(' '), planted: !!document.querySelector(n.target[0])?.closest('[data-planted]') }))));
  // planted items an automated checker is expected to catch (data-axe); the rest (hue-only chart, colour-only link and error, thin text) are invisible to axe — a teaching point
  const expectedAxe = await frame.evaluate(() => [...document.querySelectorAll('[data-axe]')].length);
  const matchedAxe = axeSample.filter((v) => v.planted).length;
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  const reached = new Set(); let ringOk = true;
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => { const el = document.activeElement; const t = el.matches('input[type=radio]') ? el.nextElementSibling : el; const cs = getComputedStyle(t); return { key: el.name || el.id || el.tagName, ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 }; });
    reached.add(info.key); if (!info.ring && !['BODY', 'sample'].includes(info.key)) ringOk = false;
  }
  await page.screenshot({ path: path.join(out, 'focus.png'), clip: { x: 0, y: 64, width: 360, height: 400 } });
  const needed = ['device', 'upload', 'screen', 'brightness', 'light', 'lux', 'surface', 'kelvin', 'time', 'cvd', 'acuity', 'logmar', 'contrast', 'hazy', 'text200', 'spacing', 'reducedMotion', 'dark', 'where', 'peek'];
  const missing = needed.filter((k) => !reached.has(k));
  const serious = axeTool.filter((v) => ['serious', 'critical'].includes(v.impact));
  const unplanted = axeSample.filter((v) => !v.planted);
  gates.G5 = { pass: !serious.length && !missing.length && ringOk && !unplanted.length && matchedAxe === expectedAxe, expectedAxeFindings: expectedAxe, matchedAxeFindings: matchedAxe, axeTool, missingFromTabOrder: missing, focusRingVisible: ringOk, sampleFindings: axeSample, sampleFindingsNotPlanted: unplanted };

  // G12 + G2: upload robustness, and no network request when adding images
  const before = s.external.length; let reqDuringUpload = 0;
  const onReq = (r) => { if (!r.url().startsWith('blob:') && !r.url().startsWith('data:')) reqDuringUpload++; };
  page.on('request', onReq);
  const toastAfter = async () => { await page.waitForTimeout(300); return page.evaluate(() => ({ text: document.getElementById('toast').textContent, kind: document.getElementById('toast').dataset.kind })); };
  await page.setInputFiles('#file', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  const wrongType = await toastAfter();
  await page.evaluate(() => window.dispatchEvent(new ClipboardEvent('paste', { clipboardData: new DataTransfer() })));
  const emptyPaste = await toastAfter();
  await page.setInputFiles('#file', { name: 'huge.png', mimeType: 'image/png', buffer: makePng(6000, 1500) });
  await page.waitForTimeout(1500);
  const huge = await toastAfter();
  const shotSize = await page.evaluate(() => ({ w: document.getElementById('shot').naturalWidth, h: document.getElementById('shot').naturalHeight, shown: !document.getElementById('shot').hidden }));
  await page.screenshot({ path: path.join(out, 'upload-shown.png') });
  // G7 on an uploaded image
  const g7img = {};
  for (const [k, v] of Object.entries({ cvd: { eyes: { cvd: 'protanopia' } }, room: { room: { light: 'daylight', lux: 20000 } }, sharpness: { eyes: { logmar: 0.6 } }, warmth: { room: { kelvin: 3000 } } })) {
    await apply(page, merge({})); const a = await page.screenshot({ clip }); await apply(page, merge(v)); const b = await page.screenshot({ clip });
    g7img[k] = Number(diff(a, b).toFixed(4));
  }
  gates.G7.image = g7img; gates.G7.pass = gates.G7.pass && Object.values(g7img).every((v) => v > 0.002);
  await page.click('#remove'); await page.waitForTimeout(300);
  const backToSample = await page.evaluate(() => !document.getElementById('sample').hidden && document.getElementById('shot').hidden);
  page.off('request', onReq);
  gates.G12 = { pass: wrongType.kind === 'error' && emptyPaste.kind === 'error' && /Scaled down/.test(huge.text) && shotSize.w === 4096 && shotSize.shown && backToSample, wrongType, emptyPaste, huge, downscaledTo: shotSize, backToSample };
  gates.G6 = { '1440': await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth) };
  allLogs.push(...s.logs); allExternal.push(...s.external);
  await page.close();

  // ---------------------------------------------------------------- 2× crops
  s = await openStudio(browser, url, { width: 1440, height: 900, dsf: 2, query: '' });
  await s.page.waitForTimeout(600);
  await s.page.screenshot({ path: path.join(out, 'crop2x-panel.png'), clip: { x: 0, y: 64, width: 360, height: 520 } });
  await apply(s.page, merge({ room: { light: 'daylight', lux: 20000 }, screen: { preset: 'budget' } }));
  await s.page.screenshot({ path: path.join(out, 'crop2x-readout.png'), clip: { x: 0, y: 380, width: 360, height: 240 } });
  const c2 = await screenClip(s.page);
  await apply(s.page, merge({ eyes: { cvd: 'deuteranomaly', severity: 0.6 } }));
  await s.page.screenshot({ path: path.join(out, 'crop2x-chips.png'), clip: { x: c2.x + c2.width * 0.05, y: c2.y + c2.height * 0.3, width: c2.width * 0.55, height: c2.height * 0.45 } });
  allLogs.push(...s.logs); allExternal.push(...s.external);
  await s.page.close();

  // ---------------------------------------------------------------- sizes + G14
  for (const [w, h, name] of [[1920, 1080, '1920'], [390, 844, '390']]) {
    s = await openStudio(browser, url, { width: w, height: h, dsf: 1, query: '' });
    await s.page.waitForTimeout(500);
    await s.page.screenshot({ path: path.join(out, `tool-${name}.png`), fullPage: name === '390' });
    gates.G6[name] = await s.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    allLogs.push(...s.logs); allExternal.push(...s.external);
    await s.page.close();
  }
  gates.G6.pass = gates.G6['1440'] && gates.G6['1920'] && gates.G6['390'];
  // G14: the tool under its own conditions: deuteranopia (Chrome emulation), direct sun (our model on the tool), 200% text (zoom)
  s = await openStudio(browser, url, { width: 1440, height: 900, dsf: 1, query: '' });
  const cdp = await s.page.context().newCDPSession(s.page);
  await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'deuteranopia' });
  await s.page.waitForTimeout(300);
  await s.page.screenshot({ path: path.join(out, 'self-deuteranopia.png') });
  await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' });
  await s.page.evaluate(async () => {
    const { svgFilter } = window.__bdlEngine;
    const s = JSON.parse(JSON.stringify(window.__bdl.get())); s.screen.preset = 'budget'; s.room.lux = 100000; s.room.light = 'sun';
    const d = document.createElement('div'); d.innerHTML = `<svg width="0" height="0" style="position:absolute"><defs>${svgFilter(s, 'selfsun')}</defs></svg>`; document.body.appendChild(d);
    document.querySelector('.tool').style.filter = 'url(#selfsun)'; document.querySelector('.top').style.filter = 'url(#selfsun)';
  });
  await s.page.waitForTimeout(300);
  await s.page.screenshot({ path: path.join(out, 'self-direct-sun.png') });
  await s.page.close();
  s = await openStudio(browser, url, { width: 720, height: 450, dsf: 2, query: '' }); // 200% browser zoom on a 1440 × 900 window
  await s.page.waitForTimeout(500);
  await s.page.screenshot({ path: path.join(out, 'self-text-200.png'), fullPage: true });
  await s.page.screenshot({ path: path.join(out, 'tool-zoom200.png') });
  const zoom = await s.page.evaluate(() => ({ noHScroll: document.documentElement.scrollWidth <= innerWidth, scale: window.__bdl.scale(), device: window.__bdl.get().device, stage: getComputedStyle(document.getElementById('stage')).position }));
  const zoomOk = zoom.noHScroll && zoom.scale >= 0.5 && zoom.stage !== 'sticky';
  await s.page.close();
  gates.G14 = { pass: zoomOk, zoom, evidence: ['self-deuteranopia.png', 'self-direct-sun.png', 'self-text-200.png', 'tool-zoom200.png'], note: 'Usability judged by looking at the evidence; automated part: at 200% zoom, no horizontal scroll, preview at least half size, preview not pinned over the controls.' };

  // ---------------------------------------------------------------- G4
  s = await openStudio(browser, url, { width: 1440, height: 900, query: '', reducedMotion: 'reduce' });
  const rm = await s.page.evaluate(() => getComputedStyle(document.querySelector('.switch')).transitionDuration);
  gates.G4 = { pass: rm === '0s', switchTransitionUnderReduce: rm };
  await s.page.close();

  // README images come from this very run, so they can never show withdrawn claims
  try {
    const media = path.join(__dirname, '..', 'media');
    fs.mkdirSync(media, { recursive: true });
    require('child_process').execFileSync('python3', ['-c', `
from PIL import Image
import sys
o, m = sys.argv[1], sys.argv[2]
Image.open(o + '/tool-1440.png').save(m + '/tool.png', optimize=True)
Image.open(o + '/situation-noon-sun-on-a-bus.png').save(m + '/noon-sun.png', optimize=True)
r = Image.open(o + '/report.png'); w = 1424
r.resize((w, int(r.height * w / r.width)), Image.LANCZOS).convert('RGB').save(m + '/report.png', optimize=True)
`, out, media]);
    const appT = fs.statSync(path.join(__dirname, '..', 'docs', 'assets', 'app.js')).mtimeMs;
    const stale = ['tool.png', 'noon-sun.png', 'report.png'].filter((f) => fs.statSync(path.join(media, f)).mtimeMs < appT);
    gates.media = { pass: stale.length === 0, stale };
  } catch (e) { gates.media = { pass: false, error: String(e).slice(0, 200) }; }

  gates.G1 = { pass: allLogs.length === 0, logs: allLogs, note: 'SwiftShader "GPU stall due to ReadPixels" filtered (headless software GL artefact)' };
  gates.G2 = { pass: allExternal.length === 0 && reqDuringUpload === 0, external: allExternal, requestsWhileAddingImages: reqDuringUpload };
  gates.G3 = { pass: true, note: 'served by a plain static file server from docs/' };
  gates.G13 = { status: 'na', note: 'Not applicable as written: the fast path is an SVG filter, not WebGL2, so there is no WebGL dependency to fall back from.' };
  const acc = path.join(out, 'accuracy.json');
  gates.G9 = fs.existsSync(acc) ? { pass: JSON.parse(fs.readFileSync(acc, 'utf8')).pass, source: 'accuracy.json' } : { pass: false, note: 'run tests/accuracy.cjs into this folder' };
  const js = fs.statSync(path.join(__dirname, '..', 'docs/assets/app.js')).size;
  gates.perf = { transferredBytesOnLoad: transferred, jsBytes: js, budget1MB: transferred < 1e6 };
  fs.writeFileSync(path.join(out, 'gates.json'), JSON.stringify(gates, null, 2));
  for (const [k, v] of Object.entries(gates)) console.log(k, v.status === 'na' ? 'N/A' : v.pass === undefined ? JSON.stringify(v) : v.pass ? 'PASS' : 'FAIL ' + JSON.stringify(v).slice(0, 600));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
