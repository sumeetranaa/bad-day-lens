# REVIEW-4: independent design review and accuracy audit (pass r3-01)

Reviewer: independent agent, 3 Dec 2026. Evidence: `src/`, METHODS.md, README.md, `_build/passes/r3-01/*` (screenshots, gates.json, accuracy.json), `node tests/properties.mjs` (all pass), and my own Playwright run on `docs/` (1440×900 and 390×844; scratch in /tmp/r4).

**Re-checked against sources, and correct:** Machado 2009 1.0 rows for all three types, with linear interpolation between 0.1 steps; Viénot/Brettel via DaltonLens (anchors 485/660 nm); all six Kang 2002 polynomials and their breakpoints; Lindbloom XYZ→sRGB; sRGB EOTF; E·ρ/π; the WCAG ratio and large-text rule (24 px, or 18.66 px bold); px/deg (37.80 desktop, 30.79 mobile). I also checked D65 vs the 6500 K blackbody: Δuv ≈ 0.003. Hand values: bus 9.6 vs physical 16.7 : 1; direct sun 4.7 vs 5.7 : 1. The Xiong et al. author list is now correct.

**Acuity-blur derivation (new).** The algebra is right. With strokes 1 MAR wide, the grating is f = 1/(2·MAR). Setting exp(−2π²σ²f²) = 0.1 gives σ = √(2 ln 10)/π · MAR = 0.683·MAR. Quadrature removal of the viewer's own K·1 gives σ = 0.683·√(MAR²−1) arcmin, so 20/40 is 1.18′ (0.74 px desktop) and 20/200 is 6.80′ (4.28 px). The labelling is honest: "author's derivation, not a published calibration", in the code, METHODS, the cant text and README.

The reasoning has one real gap. A **fixed** 10 % retained-contrast criterion is a threshold only near 30 c/deg, where human sensitivity is about 10. The simulated output is viewed by a typical-vision designer. That designer's contrast threshold at the critical frequencies of 20/40 (15 c/deg) and 20/200 (3 c/deg) is roughly 10–40× lower. So letters at the simulated acuity limit stay well above the designer's threshold. As a rough check, I normalised a Movshon–Kiorpes-form CSF to 10 at 30 c/deg and required retained contrast = 1/CSF(f). That gives K_eff ≈ 0.98 at 20/40 and ≈ 1.09 at 20/200, against 0.683. The model therefore still under-blurs, by about 1.4–1.6× in σ (my estimate), and the error is in the reassuring direction. It is far better than REVIEW-3's 0.5·(MAR−1), which was about 2.3× weaker.

The "blur-keeps-10pc-at-threshold" test is tautological: it re-evaluates the defining equation (error 1e-16). It validates nothing about vision, and the "hand checks" in accuracy.json re-run the same formula.

## Scores (0–5, not rounded up)

| | Score | Justification |
|---|---|---|
| A Accuracy & honesty | **4** | Colour, light and WCAG maths are right. Blur is now principled and honestly labelled, but it is calibrated only at 20/20 (above). A few unsourced statements remain (issue 4). |
| B Preview realism | **4** | True CSS widths, convincing frames, a sticky 58 vh preview at 390 that keeps the result visible while you change settings, and a static mobile view at 200 %. |
| C Settings panel UX | **4** | Clear light order, quiet trust chips and good situations. The empty day arc and the ghosted Light segment are still unfixed after two rounds. |
| D Interaction delight | **4** | Situations, peek, copy link and roving tabindex all work. The check popover goes stale under keyboard changes. Nothing beyond competent. |
| E Visual craft | **4** (barely) | Calm and coherent. The same two blemishes show in every hero shot (`tool-1440.png`). The full-panel 3400 K orange is still garish, though it is labelled. |
| F Sample design | **4** | Believable, and the planted issues teach. Marker 6 is now inline, but on wrap it separates from its link. |
| G Upload & report | **4** | Whole-row mobile crop, common scale and the sun caveat all landed. There is still no permalink. Dialog close-ups render body text at about 6 px while the copy says "near full size". |
| H Copy & tone | **4** | Warm, plain, honest, respectful. README still over-claims in two small places. |
| I Performance & robustness | **4** | All gates pass, with zero logs and deterministic output. The report took 8.8 s in the gate run (6.9 s in mine), up from 6.5 s. |
| J Accessibility of the tool | **4** | Focus is visible and never obscured at 390 (checked 45 tab stops), the radiogroups are one stop each, axe is clean, and 200 % zoom works. |

**Mean 4.0** (40 / 10). This is below the finish rule (4.3). No criterion reaches "a designer would share it".

## REVIEW-3 issues: status
1. Acuity blur too weak: **fixed in substance**. It was re-derived (about 2.3× stronger) and labelled. Residual: the criterion is frequency-blind (issue 1).
2. Readout and warmth inconsistency, and "a little low": **fixed**. Warmth is excluded, and METHODS gives 9.6 vs 16.7. Residual: issue 8.
3. Report sun and mobile crop: **fixed**. There is an on-tile caveat, whole rows and a common scale in both the dialog and the PNG.
4. Marker 6 overlap: **partly fixed**. It no longer covers "T6", but see issue 5.
5. Achromatopsia photopic: **fixed** by disclosure in the cant text.
6. Popover and hazy copy, and the reference note: **fixed**.
7. Day slider off state: **not fixed**. The arc is still about 80 px of dashed void, and "Not set" still parks at 06:00.
8. Readout fade ghosting the Light segment: **not fixed**. The 20 px gradient is still in app.css:238.
9. Citation tidy-ups: **partly fixed**. Xiong is fixed. The tomsguide entry, README "seven types, with severity", "14 hard gates" and the tritanomaly note are not.
10. Report permalink: **not fixed**.

## Prioritised remaining issues

### 1. The blur criterion ignores how contrast sensitivity varies with frequency, so moderate and severe loss is under-blurred (A)
Evidence: see the derivation note above. The 10 % criterion matches a typical threshold only around 30 c/deg. At 3–15 c/deg the viewer's threshold is about 0.3–3 %, so simulated "threshold" letters stay legible. The test is tautological.

Fix, in order of effort:
- (a) State it in METHODS and the Sharpness cant text: "the 10 % criterion matches a typical eye only near 20/20. For 20/80 and worse the blur is probably too weak, so read it as a lower bound."
- (b) Make the criterion frequency-dependent with a cited CSF, normalised to keep the 20/20 anchor: retained contrast = 1/CSF(f), giving K(f) = √(2 ln CSF(f))/π. Use Mannos–Sakrison, or Barten with stated parameters.
- (c) Replace the tautological test with an independent one. Render Sloan-like letters at 5 × MAR, blur them, and check that a simple template observer drops to about chance at threshold. Or compare against figures in Xiong et al. 2021.

Also note in METHODS that the preview is viewed scaled (desktop at about 0.74 at 1440) and at the viewer's own distance, so the √(MAR² − 1) subtraction holds only approximately.

### 2. The panel's two long-standing blemishes (C, E)
`tool-1440.png`, `situation-*.png`: the empty dashed arc takes about 80 px above "Not set". The Light segment ("As you are / Dark room / Indoor") shows half-faded under the sticky readout at every default view.

Fixes:
- When `time == null`, collapse `.day` to one 28 px row, "Follow a day ▸". Show the arc on focus or first input, and start the thumb at the current lux-equivalent time.
- Drop `.panel > .readout::before`. Use an opaque readout with a 1 px top rule, or `scroll-padding-bottom` on the panel equal to the readout's height.

### 3. The report image cannot be reproduced exactly, and the dialog close-up is not "near full size" (G; Arjun)
Evidence:
- The composite footer lists situation names only. Tiles inherit the current device and checks, which the image doesn't record.
- `report-dialog.png`: the close-up crop of 600 css px is drawn at about 345 px, so "Platform A · low floor" is about 6 px. The sub-copy says "Close-up shows one part near full size".

Fixes:
- Print `#s=` (the base settings) or "Base: desktop · checks: none" in the footer.
- Change the dialog copy to "Close-up shows one part, larger" (the PNG at 2× is close to 1.4 device px per css px). Or let a tile open at 1:1 on click.

### 4. Leftover unsourced or over-stated lines (A, H)
- methods.js `SOURCES.tomsguide` states "most cheap phones measured under 1,500 nits" as fact, citing a Pixel 9a article. Add "(per the brief; not re-checked)", as the phone note already does.
- README: "Colour vision (seven types, with severity)" should read "severity for the three weaker-cone types". "14 hard gates run" should read "13 apply (G13, the WebGL fallback, does not: there is no WebGL path)". gates.json marks G13 "pass" while saying it is not applicable; mark it `na`.
- METHODS: add one line saying Machado's tritanomaly matrices are the least validated in that paper (its own caveat), for Meera.

### 5. Sample markers: 6 detaches on wrap, 2 grazes text (F)
My `/tmp/r4/where.png` at 1440 desktop:
- The "6" badge ends line 1 after "see", while its dashed outline wraps to "service changes" on line 2. The `::before` breaks away from the link.
- The "2" badge overlaps the end of "…Old Town and Northgate".

Fixes:
- Put `white-space: nowrap` on `a[data-planted]` so the badge and link wrap together.
- For block markers, move the badge outside the text box (`right: -1.6rem`, or `top: 50%; translateY(-50%)`), or inline it like 6.
- Add a gate that checks badge boxes don't intersect any text node's rects.

### 6. The check popover goes stale when settings change without a pointer (D, J)
The popover closes only on pointerdown. Change colour vision with arrow keys (or Situations via keyboard), and "with these settings" keeps the old number and swatches. My run: the popover stayed open, still showing the old values, after keyboard changes.

Fix: keep the last checked element. In `update()`, recompute `checkElement(lastEl, lastPos)` if the popover is open, or close it.

### 7. The distance note ignores `eyes.distanceCm` (A, minor)
main.js:160 always prints `dev.distanceCm`. A permalink with `distanceCm: 20` blurs for 20 cm but says "Assumes 55 cm" (verified: "Assumes 55 cm … Blur here: 1.6 px").

Fix: print `S.eyes.distanceCm || dev.distanceCm`. Either expose the distance as a small control or drop it from the schema.

### 8. Excluding night-light warmth from the readout is right only in the dark (A, minor)
Warmth is applied before the room veil and lowers emitted luminance by up to about 30 %. With room light the real ratio does fall, for example on the day curve at 19:00, 300 lux, 5000 K. METHODS says the tint lowers white "without losing real contrast". That is true only at 0 lux.

Fix: compute the readout with warmth on and divide by simulated white Y. Or qualify the sentence: "…in a dark room; with room light a warm tint costs a little real contrast, not shown."

### 9. The report is slower (I)
gates.json shows 8,811 ms for six tiles, against 6.5 s last round. Profile `rasterSample` and the per-device cache, which should hit for 5 of 6 tiles. Consider a Worker for `simulate` so the dialog stays responsive.

### 10. Small craft nits (E)
- At 1440 the "Scroll for more" pill sits on the notice card, over "before you travel".
- The Typical tile has no trust chip, which reads as an omission next to the five chipped tiles. Add a quiet "No simulation" label.
- At 390 the situation chips are cut mid-word ("Bu…") with no fade edge to signal scroll.
