// Bundle the app (engine included) and copy the page, sample and fonts into docs/.
import { build } from 'esbuild';
import { cpSync, mkdirSync, copyFileSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

rmSync('docs/assets', { recursive: true, force: true });
mkdirSync('docs/assets/fonts', { recursive: true });
mkdirSync('docs/sample', { recursive: true });
copyFileSync('node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2', 'docs/assets/fonts/inter-tight-latin.woff2');
copyFileSync('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2', 'docs/assets/fonts/manrope-wght.woff2');
await build({ entryPoints: ['src/app/main.js'], bundle: true, format: 'esm', target: 'es2020', minify: true, outfile: 'docs/assets/app.js' });
cpSync('src/app/app.css', 'docs/assets/app.css');
for (const f of ['favicon.png', 'apple-touch-icon.png', 'brand-logo.png']) cpSync(`src/app/${f}`, `docs/assets/${f}`);
cpSync('src/sample/index.html', 'docs/sample/index.html');
cpSync('src/sample/sample.css', 'docs/sample/sample.css');
for (const f of ['chart.svg', 'chart-dark.svg']) cpSync(`src/sample/${f}`, `docs/sample/${f}`);
// version-stamp asset URLs so browsers never keep a stale copy
const hash = createHash('sha256').update(readFileSync('docs/assets/app.js')).update(readFileSync('docs/assets/app.css')).digest('hex').slice(0, 10);
const page = readFileSync('src/app/index.html', 'utf8').replace('assets/app.css', `assets/app.css?v=${hash}`).replace('assets/app.js', `assets/app.js?v=${hash}`);
writeFileSync('docs/index.html', page);
// the same page at the repo root so the site opens at /bad-day-lens/ with either Pages setting
writeFileSync('index.html', page.replaceAll('href="assets/', 'href="docs/assets/').replaceAll('src="assets/', 'src="docs/assets/').replaceAll('src="sample/index.html"', 'src="docs/sample/index.html"'));
console.log('built', hash);
