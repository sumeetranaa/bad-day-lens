// Verify our CIEDE2000 against colour-science on 3,005 Lab pairs
// (random pairs plus hue-wraparound and achromatic edge cases).
import { readFileSync } from 'node:fs';
import { ciede2000 } from './color.mjs';
const { a, b, d } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
let worst = 0;
for (let i = 0; i < a.length; i++) worst = Math.max(worst, Math.abs(ciede2000(a[i], b[i]) - d[i]));
const pass = worst < 1e-6;
console.log(JSON.stringify({ test: 'ciede2000-vs-colour-science', pairs: a.length, maxAbsError: worst, pass }));
process.exit(pass ? 0 : 1);
