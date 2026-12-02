// Generate METHODS.md from src/engine/methods.js — the same data the
// interface reads its trust labels from. Run: node scripts/gen-methods.mjs
import { writeFileSync } from 'node:fs';
import { TRUST, SOURCES, SETTINGS, SCREENS, ROOMS, SURFACES, DEVICES, ACUITY, LOGMAR_MAX, BLUR_K, HAZY, GLARE, CONTRAST_SIGMA_DEG } from '../src/engine/methods.js';

const src = (k) => (k === 'assumption' ? "**Author's assumption**" : SOURCES[k] ? `Source: ${SOURCES[k]}` : k);
const row = (...c) => `| ${c.join(' | ')} |`;
const L = [];
L.push('# Methods', '');
L.push('How Bad Day Lens models a bad day, setting by setting. This file is generated from `src/engine/methods.js`, the same data the interface reads its trust labels from, so the two cannot disagree. Every constant is either sourced or marked as an author\'s assumption.', '');
L.push('Order of operations, as light travels: **SCREEN → ROOM → EYES → encode for your display**. Every step works in linear light (sRGB decoded with the IEC 61966-2-1 transfer function), in floating point. One function (`buildPlan` in `src/engine/plan.js`) turns the settings into an ordered list of operations; the reference engine (`reference.js`) and the fast SVG filter (`svg.js`) both execute that same list.', '');
L.push('## Trust labels', '');
L.push(row('Label', 'Meaning'), row('---', '---'));
L.push(row(`${TRUST.standard.label} (filled circle)`, 'A published, widely used model, applied as published.'));
L.push(row(`${TRUST.approx.label} (half circle)`, "A reasonable model with known gaps, or built on an author's assumption."));
L.push(row(`${TRUST.checks.label} (outlined square)`, "Not a simulation: a real rule applied to the sample's own CSS."));
L.push('');
L.push('## Settings', '');
for (const [key, s] of Object.entries(SETTINGS)) {
  L.push(`### ${key} — ${TRUST[s.trust].label}`, '', `**Model.** ${s.model}`, '', `**What this can't tell you.** ${s.cant}`, '');
}
L.push('## Formulas', '');
L.push('**Screen and room** (per channel, linear value *v*):', '');
L.push('- Peak luminance at the chosen brightness: *W* = peak nits × brightness.');
L.push('- Black level fraction: *b* = 1 ÷ native contrast (0 for the ideal reference screen).');
L.push('- Reflected ambient luminance: *L*<sub>amb</sub> = *E* · ρ ÷ π (*E* in lux, ρ the surface reflectance).');
L.push('- On-screen value: out = (*W*·(*b* + (1 − *b*)·*v*) + *L*<sub>amb</sub>) ÷ (*W* + *L*<sub>amb</sub>), so white stays at 1 on your display.');
L.push('- Contrast readout: (*W* + *L*<sub>amb</sub>) ÷ (*W*·*b* + *L*<sub>amb</sub>).');
L.push('- Gamut (approximation): each colour is pulled towards its own Rec. 709 luminance by (1 − *k*), where *k* is the preset\'s sRGB coverage fraction. Coverage is an area overlap, not a saturation percentage, so this is only a stand-in.');
L.push('- Warmth: Kang et al. (2002) cubic fit of the Planckian locus gives the chromaticity of a *K*-kelvin white; converted to linear sRGB and divided by the 6500 K result, then scaled so the largest gain is 1.', '');
L.push('**Eyes**:', '');
L.push(`- Acuity blur: minimum angle of resolution MAR = 10^logMAR arcmin; Gaussian σ = ${BLUR_K} × (MAR − 1) arcmin (**UNVERIFIED author's assumption**: not yet checked against Xiong & Legge 2021), converted to the simulated device's CSS px with px/degree = distance × tan(1°) ÷ 2.54 × CSS px per inch. Capped at logMAR ${LOGMAR_MAX}.`);
L.push(`- Contrast sensitivity: values are taken to a gamma-2.2 perceptual space, mixed with a local mean (Gaussian, σ = ${CONTRAST_SIGMA_DEG}° of visual angle) as out = c·p + (1 − c)·mean, then returned to linear. **Author's assumption** for the space and the radius.`);
L.push(`- Hazy lens (**author's assumptions**): veiling glare mixes ${GLARE.amount * 100}% of a wide blur (σ = ${GLARE.sigmaDeg}°); extra blur equivalent to logMAR ${HAZY.logmar}; contrast × ${HAZY.contrast}; yellowing gains ${HAZY.yellow.join(', ')} on R, G, B.`);
L.push('- Colour vision: Machado (2009) 3×3 matrices for protanomaly, deuteranomaly and tritanomaly, interpolated linearly between the published 0.1 severity steps; Viénot (1999) single matrices for protanopia and deuteranopia; Brettel (1997) two half-plane projections for tritanopia; achromatopsia as Rec. 709 luminance. All applied to linear RGB.', '');
L.push('## Constants', '');
L.push('### Screens', '', row('Preset', 'Peak (nits)', 'Native contrast', 'sRGB coverage', 'Sources'), row('---', '---', '---', '---', '---'));
for (const s of Object.values(SCREENS)) L.push(row(s.name, s.peakNits, Number.isFinite(s.contrast) ? `${s.contrast}:1` : 'ideal (∞)', s.gamut < 1 ? `${s.gamut * 100}%` : 'full', Object.entries(s.sources).map(([k, v]) => `${k}: ${v === 'assumption' ? "author's assumption" : v}`).join('; ')));
L.push('', 'The phone preset uses a measured peak only; no published contrast or gamut measurement was found, so those are assumptions. Peak brightness is reached only outdoors with auto-brightness.', '');
L.push('### Room light', '', row('Preset', 'Lux', 'Source'), row('---', '---', '---'));
for (const r of Object.values(ROOMS)) L.push(row(r.name, r.lux.toLocaleString('en-IN'), r.source === 'assumption' ? "Author's assumption" : 'Brief (typical ranges: overcast 1,000–4,000; daylight 8,000–30,000; direct sun 80,000–200,000)'));
L.push('', '### Screen surface reflectance', '', row('Surface', 'ρ', 'Source'), row('---', '---', '---'));
for (const s of Object.values(SURFACES)) L.push(row(s.name, s.rho, "Author's assumption"));
L.push('', '### Devices', '', row('Device', 'Viewport (CSS px)', 'CSS px per inch', 'Viewing distance', 'Source'), row('---', '---', '---', '---', '---'));
for (const d of Object.values(DEVICES)) L.push(row(d.name, `${d.w} × ${d.h}`, `${d.cssPpi} (author's assumption)`, `${d.distanceCm} cm (author's assumption)`, d.source === 'statcounter' ? 'Viewport: StatCounter India 2026 (per the brief)' : 'Viewport by convention, not researched'));
L.push('', '### Sharpness presets', '', row('Preset', 'logMAR'), row('---', '---'));
for (const a of Object.values(ACUITY)) L.push(row(a.name, a.logmar.toFixed(2)));
L.push('', '## Sources', '');
for (const [k, v] of Object.entries(SOURCES)) if (k !== 'assumption') L.push(`- **${k}**: ${v}`);
L.push('', '## Limits', '');
for (const l of [
  'Pupil adaptation is ignored: in bright light real eyes adapt, which this model does not capture.',
  'People vary. Every eye setting shows one typical case, not what any particular person sees.',
  "The preview runs on your own display. The tool can lift blacks and cut contrast; it cannot make your screen brighter than it is.",
  'Gamut coverage is an area overlap with sRGB, not a saturation percentage; the gamut step is a stand-in.',
  'No field loss (glaucoma, macular scotoma, tunnel vision) is simulated: done properly it needs eye tracking and gaze-contingent rendering.',
  'Digital blur stands in for optical blur only roughly, and only up to about logMAR 1.5.',
  'Reflectance, indoor and dark-room light levels, device sizes and viewing distances are assumptions.',
  'This is not a medical or diagnostic tool and does not tell anyone what condition they have.',
]) L.push(`- ${l}`);
writeFileSync('METHODS.md', L.join('\n') + '\n');
console.log('METHODS.md written,', L.length, 'lines');
