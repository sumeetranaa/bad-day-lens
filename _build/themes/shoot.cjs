const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch();
  for (const n of ['1-daylight', '2-after-dark', '3-lens', '4-field-report', '5-spectrum']) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    await p.goto('file://' + path.join(__dirname, n + '.html')); await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(__dirname, n + '.png') }); await p.close();
  }
  await b.close();
})();
