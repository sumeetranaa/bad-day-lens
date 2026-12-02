const { serve, launch, openStudio } = require('/home/user/bad-day-lens/scripts/serve.cjs');
const out = process.argv[2];
(async () => {
  const { server, url } = await serve();
  const b = await launch();
  const R = {};
  // 1. report from an uploaded screenshot (a 2400x1500 PNG made in-page)
  let { page, logs, external } = await openStudio(b, url, {});
  await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 2400; c.height = 1500; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 2400, 1500);
    ['#d33', '#3a3', '#33d', '#999', '#fc0'].forEach((col, i) => { g.fillStyle = col; g.fillRect(100 + i * 440, 200, 380, 380); });
    g.fillStyle = '#222'; g.font = '80px sans-serif'; g.fillText('Your screenshot test', 100, 900);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    await window.__bdl.loadImage(new File([blob], 'x.png', { type: 'image/png' }));
  });
  await page.waitForTimeout(800);
  const t0 = Date.now();
  page.evaluate(() => window.__bdl.openReport());
  await page.waitForFunction(() => { const r = window.__bdl.reportState(); return r && r.done === 6 && r.working === 0; }, null, { timeout: 120000 }).catch(() => {});
  R.shotReport = { ms: Date.now() - t0, st: await page.evaluate(() => window.__bdl.reportState()) };
  await page.screenshot({ path: out + '/shot-report.png' });
  // keyboard: Tab through dialog, swap tile 2 with keyboard, Escape closes
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  R.focusAfter3Tabs = await page.evaluate(() => document.activeElement.outerHTML.slice(0, 80));
  await page.evaluate(() => document.querySelectorAll('#tiles select')[1].focus());
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(300);
  R.swapped = await page.evaluate(() => window.__bdl.reportState().ids[1]);
  await page.waitForFunction(() => window.__bdl.reportState().working === 0, null, { timeout: 60000 }).catch(() => {});
  await page.keyboard.press('Escape');
  R.dialogClosed = await page.evaluate(() => !document.getElementById('report').open);
  R.framesLeft = await page.evaluate(() => document.querySelectorAll('body > iframe').length);
  // rapid slider drags
  const sl = await page.$('#lux'); const bb = await sl.boundingBox();
  await page.mouse.move(bb.x + 2, bb.y + bb.height / 2); await page.mouse.down();
  for (let i = 0; i < 60; i++) await page.mouse.move(bb.x + (i % 20) * bb.width / 20, bb.y + bb.height / 2);
  await page.mouse.up();
  const ts = await page.$('#time'); const tb = await ts.boundingBox();
  await page.mouse.move(tb.x + 2, tb.y + tb.height / 2); await page.mouse.down();
  for (let i = 0; i < 60; i++) await page.mouse.move(tb.x + (i % 30) * tb.width / 30, tb.y + tb.height / 2);
  await page.mouse.up();
  await page.waitForTimeout(500);
  R.logs1 = logs; R.external1 = external;
  await page.close();
  // 2. 320 px wide phone
  ({ page, logs } = await openStudio(b, url, { width: 320, height: 640, dsf: 2 }));
  await page.waitForTimeout(500);
  R.w320 = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  await page.screenshot({ path: out + '/w320.png' });
  page.evaluate(() => window.__bdl.openReport());
  await page.waitForFunction(() => { const r = window.__bdl.reportState(); return r && r.done === 6 && r.working === 0; }, null, { timeout: 120000 }).catch(() => {});
  await page.screenshot({ path: out + '/w320-report.png' });
  R.logs2 = logs;
  console.log(JSON.stringify(R, null, 1));
  await b.close(); server.close();
})();
