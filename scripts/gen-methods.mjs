// Generate METHODS.md from src/engine/methods.js — the same data the
// interface reads its trust labels from. Run: node scripts/gen-methods.mjs
import { writeFileSync } from 'node:fs';
import { TRUST, SOURCES, SETTINGS, SCREENS, ROOMS, SURFACES, DEVICES, ACUITY, LOGMAR_MAX, BLUR_K, BLUR_CRITERION, HAZY, GLARE, CONTRAST_SIGMA_DEG } from '../src/engine/methods.js';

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
L.push('- Contrast readout: black and white are run through the same colour pipeline as the preview, then compared with the WCAG 2 contrast formula, (*L*<sub>1</sub> + 0.05) ÷ (*L*<sub>2</sub> + 0.05). Click-to-check uses the same formula on the clicked text, so the two numbers always agree. The 4.5 : 1 mark is WCAG AA for body text; WCAG does not define lighting, so it is shown as a yardstick, not a pass or fail. WCAG\'s 0.05 term already stands for some ambient flare; here it is added on top of the modelled reflection, so the numbers are conservative and in bright light can be well below the physical ratio (for example 9.6 : 1 against a physical 16.7 : 1 for the phone at 30,000 lux). The panel shows both. The readout uses brightness, black level and room light only: eye settings and the night-light tint are left out of it. In a dark room a warm tint costs no real contrast; with room light it costs a little (white gets dimmer while the reflection stays), which the readout does not show.');
L.push('- Gamut (approximation): each colour is pulled towards its own Rec. 709 luminance, keeping a fraction √*k* of its chroma, where *k* is the preset\'s sRGB area coverage (area grows roughly with chroma squared). Coverage is an area overlap, not a saturation percentage, so this is only a stand-in.');
L.push('- Warmth (night light): Kang et al. (2002) cubic fit of the Planckian locus gives the chromaticity of a *K*-kelvin white; converted to linear sRGB and divided by the 6500 K blackbody result (not D65; the two differ by Δuv ≈ 0.003), then scaled so the largest gain is 1. Applied to the light the screen emits, before the room\'s reflected light is added, so the reflected light stays neutral. Chromatic adaptation is not modelled.', '');
L.push('**Eyes**:', '');
L.push(`- Acuity blur (**author's derivation**, not a published calibration): MAR = 10^logMAR arcmin. A letter at the acuity limit has strokes one MAR wide, a grating of 1 ÷ (2·MAR) cycles per arcmin. It counts as at threshold when a Gaussian blur keeps ${BLUR_CRITERION * 100}% of that contrast (the assumption). A Gaussian's MTF is exp(−2π²σ²f²), so the total blur is σ = K·MAR with K = √(2 ln 10) ÷ π ≈ ${BLUR_K.toFixed(3)}. The viewer's own typical eye already gives K·1, so the simulated blur is σ = K·√(MAR² − 1) arcmin. A test checks that the code implements this formula; it does not validate the criterion itself. **Known weakness:** a fixed 10% matches a typical eye\'s threshold only near 30 cycles per degree (20/20). At the coarser detail that limits 20/40 to 20/200, a typical viewer can see far lower contrast, so letters at the simulated limit stay more legible than they would for that person. Independent estimates suggest the blur is too small there by about 1.25–1.35× (with the Mannos–Sakrison 1974 curve) to 1.4–1.6× (with a Movshon–Kiorpes-form curve), so read it as a lower bound. The subtraction of the viewer\'s own blur is also only approximate, because the preview is shown scaled and at the viewer\'s own distance. Converted to the simulated device's CSS px with px/degree = distance × tan(1°) ÷ 2.54 × CSS px per inch. Capped at logMAR ${LOGMAR_MAX}.`);
L.push(`- Contrast sensitivity: values are taken to a gamma-2.2 perceptual space, mixed with a local mean (Gaussian, σ = ${CONTRAST_SIGMA_DEG}° of visual angle) as out = c·p + (1 − c)·mean, then returned to linear. **Author's assumption** for the space and the radius.`);
L.push(`- Hazy lens (**author's assumptions**): veiling glare mixes ${GLARE.amount * 100}% of a wide blur (σ = ${GLARE.sigmaDeg}°); extra blur equivalent to logMAR ${HAZY.logmar}; contrast × ${HAZY.contrast}; yellowing gains ${HAZY.yellow.join(', ')} on R, G, B, applied before the colour-vision step (the lens filters light before it reaches the cones).`);
L.push('- Colour vision: Machado (2009) 3×3 matrices for protanomaly, deuteranomaly and tritanomaly, interpolated linearly between the published 0.1 severity steps; Viénot (1999) single matrices for protanopia and deuteranopia; Brettel (1997) two half-plane projections for tritanopia; achromatopsia as Rec. 709 luminance (labelled an approximation: it shows only the loss of colour). All applied to linear RGB. Machado et al. note that their tritanomaly matrices are the least validated of the three, so treat that setting with more caution.', '');
L.push('## Constants', '');
L.push('### Screens', '', row('Preset', 'Peak (nits)', 'Native contrast', 'sRGB coverage', 'Sources'), row('---', '---', '---', '---', '---'));
for (const s of Object.values(SCREENS)) L.push(row(s.name, s.peakNits, Number.isFinite(s.contrast) ? `${s.contrast}:1` : 'ideal (∞)', s.gamut < 1 ? `${s.gamut * 100}%` : 'full', Object.entries(s.sources).map(([k, v]) => `${k}: ${v === 'assumption' ? "author's assumption" : v}`).join('; ')));
L.push('', 'The phone preset uses a measured peak only; no published contrast or gamut measurement was found, so those are assumptions. Peak brightness is reached only outdoors with auto-brightness.', '');
L.push('### Room light', '', row('Preset', 'Lux', 'Source'), row('---', '---', '---'));
for (const r of Object.values(ROOMS)) L.push(row(r.name, r.lux.toLocaleString('en-GB'), r.source === 'assumption' ? "Author's assumption" : 'Brief (typical ranges: overcast 1,000–4,000; daylight 8,000–30,000; direct sun 80,000 and up). The light slider stops at 120,000 (author\'s assumption: roughly the clear-sky peak at ground level).'));
L.push('', '### Screen surface reflectance', '', row('Surface', 'ρ', 'Source'), row('---', '---', '---'));
for (const s of Object.values(SURFACES)) L.push(row(s.name, s.rho, "Author's assumption (diffuse only; a glossy screen scatters less but mirrors bright sources, which is not modelled)"));
L.push('', '### Devices', '', row('Device', 'Viewport (CSS px)', 'CSS px per inch', 'Viewing distance', 'Source'), row('---', '---', '---', '---', '---'));
for (const d of Object.values(DEVICES)) L.push(row(d.name, `${d.w} × ${d.h}`, `${d.cssPpi} (author's assumption)`, `${d.distanceCm} cm (author's assumption)`, d.source === 'statcounter' ? 'Viewport: StatCounter India 2026 (per the brief)' : 'Viewport by convention, not researched'));
L.push('', '### Sharpness presets', '', row('Preset', 'logMAR'), row('---', '---'));
for (const a of Object.values(ACUITY)) L.push(row(a.name, a.logmar.toFixed(2)));
L.push('', '## Sources', '');
for (const [k, v] of Object.entries(SOURCES)) if (k !== 'assumption') L.push(`- **${k}**: ${v}`);
L.push('', '## Limits', '');
for (const l of [
  'Pupil adaptation is ignored: in bright light real eyes adapt, which this model does not capture.',
  'Chromatic adaptation is ignored: eyes adjust to a warm night light within minutes, so warm settings look more orange here than they feel.',
  'Only diffuse reflection is modelled. Mirror-like reflections of the sun or a lamp in a glossy screen are not.',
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
