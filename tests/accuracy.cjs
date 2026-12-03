// Browser accuracy tests (brief, section 5). Usage: node tests/accuracy.cjs <outDir>
//  A. fast path (SVG filter) vs reference engine, per setting group: ΔE2000 mean ≤ 1.0, p99 ≤ 3.0
//  B. our colour-vision models vs Chrome DevTools' own emulation (reported honestly)
//  C. blur calibration: measured edge spread vs the specified sigma (within 5%),
//     and sigma follows the pixels-per-degree formula across devices/distances
const fs = require('fs');
const path = require('path');
const http = require('http');
const { PNG } = require('pngjs');
const { chromium } = require('playwright');
const { build } = require('esbuild');

const root = path.resolve(__dirname, '..');
const out = path.resolve(process.argv[2] || '_build/passes/tests');
fs.mkdirSync(out, { recursive: true });

(async () => {
  const { compare } = await import('./color.mjs');
  await build({ entryPoints: [path.join(__dirname, 'harness.js')], bundle: true, format: 'esm', outfile: path.join(__dirname, '.out/harness.js'), logLevel: 'silent' });
  fs.writeFileSync(path.join(__dirname, '.out/harness.html'), '<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#fff}img{display:block}</style><svg width="0" height="0" style="position:absolute"><defs id="defs"></defs></svg><img id="chart"><script type="module" src="harness.js"></script>');
  const server = http.createServer((req, res) => {
    const f = path.join(__dirname, '.out', req.url.split('?')[0]);
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' });
    res.end(fs.readFileSync(f));
  });
  await new Promise((r) => server.listen(4310, r));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 520, height: 340 }, deviceScaleFactor: 1 });
  const logs = [];
  page.on('console', (m) => { if (!/GPU stall/.test(m.text())) logs.push(m.text()); });
  page.on('pageerror', (e) => logs.push(e.message));
  await page.goto('http://localhost:4310/harness.html');
  await page.waitForFunction(() => window.harness);
  await page.evaluate(() => window.harness.ready);
  const { W, H } = await page.evaluate(() => window.harness.size);
  const shot = async () => PNG.sync.read(await page.locator('#chart').screenshot()).data;
  const decode = (url) => PNG.sync.read(Buffer.from(url.split(',')[1], 'base64')).data;
  const report = { A: [], B: [], C: [] };

  // ---------------------------------------------------------------- A
  const groups = {
    'screen: budget laptop': { screen: { preset: 'budget', brightness: 1 } },
    'room: daylight 20,000 lux': { room: { light: 'daylight', lux: 20000, surface: 'glossy', kelvin: 6500 } },
    'room: direct sun, budget': { screen: { preset: 'budget', brightness: 1 }, room: { light: 'sun', lux: 100000, surface: 'glossy', kelvin: 6500 } },
    'room: warmth 3400 K': { room: { light: 'asis', lux: 0, surface: 'glossy', kelvin: 3400 } },
    'eyes: protanomaly 0.6': { eyes: { cvd: 'protanomaly', severity: 0.6, logmar: 0, distanceCm: null, contrast: 1, hazy: false } },
    'eyes: deuteranomaly 0.6': { eyes: { cvd: 'deuteranomaly', severity: 0.6, logmar: 0, distanceCm: null, contrast: 1, hazy: false } },
    'eyes: tritanomaly 0.6': { eyes: { cvd: 'tritanomaly', severity: 0.6, logmar: 0, distanceCm: null, contrast: 1, hazy: false } },
    'eyes: protanopia': { eyes: { cvd: 'protanopia', severity: 1, logmar: 0, distanceCm: null, contrast: 1, hazy: false } },
    'eyes: deuteranopia': { eyes: { cvd: 'deuteranopia', severity: 1, logmar: 0, distanceCm: null, contrast: 1, hazy: false } },
    'eyes: tritanopia': { eyes: { cvd: 'tritanopia', severity: 1, logmar: 0, distanceCm: null, contrast: 1, hazy: false } },
    'eyes: achromatopsia': { eyes: { cvd: 'achromatopsia', severity: 1, logmar: 0, distanceCm: null, contrast: 1, hazy: false } },
    'eyes: 20/80 blur': { eyes: { cvd: 'typical', severity: 0.6, logmar: Math.log10(4), distanceCm: null, contrast: 1, hazy: false } },
    'eyes: logMAR 1.0 blur': { eyes: { cvd: 'typical', severity: 0.6, logmar: 1, distanceCm: null, contrast: 1, hazy: false } },
    'eyes: contrast 50%': { eyes: { cvd: 'typical', severity: 0.6, logmar: 0, distanceCm: null, contrast: 0.5, hazy: false } },
    'eyes: hazy lens': { eyes: { cvd: 'typical', severity: 0.6, logmar: 0, distanceCm: null, contrast: 1, hazy: true } },
    'combined: noon on a bus': { device: 'mobile', screen: { preset: 'budget', brightness: 1 }, room: { light: 'daylight', lux: 30000, surface: 'glossy', kelvin: 6500 }, eyes: { cvd: 'deuteranomaly', severity: 0.6, logmar: 0.3, distanceCm: null, contrast: 0.8, hazy: false } },
  };
  for (const [name, settings] of Object.entries(groups)) {
    const { ref, labels } = await page.evaluate((s) => window.harness.apply(s), settings);
    await page.waitForTimeout(60);
    const fast = await shot();
    // Spatial operations: exclude a 2σ border, where edge handling outside the
    // image is undefined (SVG pads with transparent black; documented).
    const { buildPlan } = await import('../src/engine/plan.js');
    const { DEFAULTS } = await import('../src/engine/core.js');
    const full = Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), JSON.parse(JSON.stringify(settings)));
    const maxSigma = Math.max(0, ...buildPlan(full).ops.filter((o) => o.sigma).map((o) => o.sigma));
    const border = Math.min(Math.floor(Math.min(W, H) / 2) - 20, Math.ceil(2 * maxSigma));
    const mask = new Uint8Array(W * H).map((_, i) => { const x = i % W, y = Math.floor(i / W); return x >= border && x < W - border && y >= border && y < H - border ? 1 : 0; });
    const r = compare(decode(ref), fast, border > 0 ? mask : null);
    const pass = r.mean <= 1.0 && r.p99 <= 3.0;
    report.A.push({ group: name, plan: labels.join(' → '), borderExcludedPx: border, meanDE2000: +r.mean.toFixed(3), p99DE2000: +r.p99.toFixed(3), maxDE2000: +r.max.toFixed(2), pass });
    if (!pass) { fs.writeFileSync(path.join(out, `fail-${name.replace(/\W+/g, '-')}-fast.png`), PNG.sync.write(Object.assign(new PNG({ width: W, height: H }), { data: fast }))); fs.writeFileSync(path.join(out, `fail-${name.replace(/\W+/g, '-')}-ref.png`), Buffer.from(ref.split(',')[1], 'base64')); }
  }

  // ---------------------------------------------------------------- B
  const cdp = await page.context().newCDPSession(page);
  await page.evaluate(() => window.harness.plain());
  const ours = {
    protanopia: [['Machado 2009, protanomaly 1.0', { eyes: { cvd: 'protanomaly', severity: 1 } }], ['Viénot 1999 (what the tool uses)', { eyes: { cvd: 'protanopia', severity: 1 } }]],
    deuteranopia: [['Machado 2009, deuteranomaly 1.0', { eyes: { cvd: 'deuteranomaly', severity: 1 } }], ['Viénot 1999 (what the tool uses)', { eyes: { cvd: 'deuteranopia', severity: 1 } }]],
    tritanopia: [['Machado 2009, tritanomaly 1.0', { eyes: { cvd: 'tritanomaly', severity: 1 } }], ['Brettel 1997 (what the tool uses)', { eyes: { cvd: 'tritanopia', severity: 1 } }]],
    achromatopsia: [['Rec. 709 luminance (what the tool uses)', { eyes: { cvd: 'achromatopsia', severity: 1 } }]],
  };
  const original = decode(await page.evaluate(() => window.harness.original()));
  for (const [type, models] of Object.entries(ours)) {
    await cdp.send('Emulation.setEmulatedVisionDeficiency', { type });
    await page.waitForTimeout(150);
    const chrome = await shot();
    fs.writeFileSync(path.join(out, `chrome-${type}.png`), PNG.sync.write(Object.assign(new PNG({ width: W, height: H }), { data: chrome })));
    for (const [label, partial] of models) {
      const s = { eyes: { cvd: 'typical', severity: 1, logmar: 0, distanceCm: null, contrast: 1, hazy: false, ...partial.eyes } };
      const ref = await page.evaluate(({ o, s }) => window.harness.simulateRaw(o, 480, 300, s), { o: Array.from(original), s });
      const r = compare(Uint8ClampedArray.from(ref), chrome);
      report.B.push({ chromeEmulation: type, ourModel: label, meanDE2000: +r.mean.toFixed(3), p99DE2000: +r.p99.toFixed(3) });
    }
  }
  await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'none' });

  // ---------------------------------------------------------------- C
  const edge = await page.evaluate(() => window.harness.stepEdge());
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const spread = (data, w, row) => {
    const p = []; for (let x = 0; x < w; x++) p.push(lin(data[(row * w + x) * 4 + 1]));
    const lo = Math.min(...p), hi = Math.max(...p);
    const at = (t) => { const target = lo + t * (hi - lo); for (let x = 1; x < w; x++) if (p[x] >= target && p[x - 1] < target) return x - 1 + (target - p[x - 1]) / (p[x] - p[x - 1]); return NaN; };
    return at(0.9) - at(0.1);
  };
  // σ ≥ 2 px: below that, measuring a 10–90% edge on whole pixels is itself ~6% uncertain
  for (const logmar of [0.9, 1.1, 1.4]) {
    const s = { eyes: { cvd: 'typical', severity: 0.6, logmar, distanceCm: null, contrast: 1, hazy: false } };
    const { sigma } = await page.evaluate((s) => window.harness.apply(s, { reference: true }), s);
    const ref = await page.evaluate(({ e, s }) => window.harness.simulateRaw(e, 240, 40, s), { e: edge, s });
    await page.waitForTimeout(60);
    const fast = await shot();
    const expected = 2.5631 * sigma; // 10–90% width of a Gaussian-blurred step
    const mRef = spread(ref, 240, 20), mFast = spread(fast, 240, 20);
    report.C.push({ logmar, sigmaPx: +sigma.toFixed(3), expected10to90: +expected.toFixed(3), reference: +mRef.toFixed(3), fastPath: +mFast.toFixed(3), refError: +(Math.abs(mRef - expected) / expected).toFixed(4), fastError: +(Math.abs(mFast - expected) / expected).toFixed(4), pass: Math.abs(mRef - expected) / expected < 0.05 && Math.abs(mFast - expected) / expected < 0.05 });
  }
  // sigma against values computed by hand (calculator, not this code):
  // px/deg = distance × tan 1° ÷ 2.54 × CSS px per inch; sigma = 0.6831 × √(10² − 1) arcmin ÷ 60 × px/deg
  const { blurSigmaPx, pxPerDegree } = await import('../src/engine/plan.js');
  const { DEFAULTS } = await import('../src/engine/core.js');
  const HAND = [['desktop', null, 37.7964, 4.2814], ['mobile', null, 30.7869, 3.4874], ['mobile', 64, 61.5738, 6.9749], ['tablet', 20, 18.1423, 2.0551]];
  for (const [device, dist, ppdHand, sigHand] of HAND) {
    const s = JSON.parse(JSON.stringify(DEFAULTS)); s.device = device; s.eyes.distanceCm = dist; s.eyes.logmar = 1;
    const ppd = pxPerDegree(s); const sig = blurSigmaPx(s);
    report.C.push({ handCheck: `${device} @ ${dist || 'default'} cm, logMAR 1`, pxPerDegree: +ppd.toFixed(4), pxPerDegreeByHand: ppdHand, sigmaPx: +sig.toFixed(4), sigmaByHand: sigHand, pass: Math.abs(ppd - ppdHand) < 5e-4 && Math.abs(sig - sigHand) < 5e-4 });
  }

  report.consoleLogs = logs;
  report.pass = report.A.every((r) => r.pass) && report.C.every((r) => r.pass) && logs.length === 0;
  fs.writeFileSync(path.join(out, 'accuracy.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 1));
  await browser.close();
  server.close();
  process.exit(report.pass ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
