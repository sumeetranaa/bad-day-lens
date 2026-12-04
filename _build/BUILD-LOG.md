# Build log — Bad Day Lens

Raw material for the case study on Sumeet's portfolio. Sumeet makes the
decisions; the AI builds, measures and reports.

---

## Brief and decisions by Sumeet

Recorded 2 Dec 2026.

| Decision | What Sumeet decided | Options ruled out, and why |
| --- | --- | --- |
| Idea | "Bad Day Lens", chosen from three ideas | The other two ideas (not built) |
| Layout | Settings left, preview right; Desktop / Tablet / Mobile; sample by default; own screenshot by drop, paste or picker | — |
| Stack | No AI API, no backend: static files only, nothing uploaded leaves the device | Servers, accounts, analytics, AI features |
| Scope | Web app first; engine in src/engine with no DOM in its core so an extension could reuse it | A Chrome extension (later), a URL box (sites block framing; Chrome is removing SVG filters on cross-origin iframes) |
| Look | **"Keep it clean, minimal kind of appearance that we have already provided for Payment Motion Studio. I want the same kind of treatment."** (2 Dec 2026, in chat) | The three-direction exploration the brief planned for M0 — superseded by his decision |
| Core goal | "Person can visualize how the designs will appear under different kind of settings" | — |
| Tone | Warm, human, quietly clever; "everyone has bad days" | Pity or fear language; "experience a disability" framing |
| Not built | Glaucoma, scotoma, tunnel vision, dyslexia, cognitive, tremor, intoxication simulations; Ishihara-style tests | Research: field loss needs eye tracking; simulations can raise pity (Silverman; Nario-Redmond 2017) |

## Corrections from Sumeet

_None yet._

## AI did / Sumeet decided

| Pass | What the AI did | Which decision it served |
| --- | --- | --- |
| M0 | Created the repository (private: the only kind this session can create; Sumeet to make it public for Pages), `build` branch, structure, MIT licence | Hosting decision |
| M0 | Machado (2009) matrices generated from colour-science 0.4.7 rather than typed from memory (a remembered value turned out wrong) | "Every constant traces to a source" |

## Pass log

### M0 — first real screen (commit 2caac70)
Shell, Ridebell sample, engine core; still at 1440×900 with Budget laptop + Daylight + deuteranomaly (`passes/m0/`). Contrast readout 2.0:1 in daylight on the budget laptop, consistent with the brief's "below 2:1 in strong sun".

### M1 pass 1 — engine and accuracy tests
- One plan, two executors (reference JS, SVG filter). Viénot 1999 and Brettel 1997 constants extracted from DaltonLens; Brettel re-expressed in linear RGB (max difference 1.4e-15). Warmth via Kang 2002 (matches colour-science to 2.5e-9).
- **Accuracy results** (`passes/m1-01/accuracy.json`): fast path vs reference, all 16 groups pass (worst p99 1.43 ΔE2000; spatial groups exclude a 2σ border); Chrome DevTools emulation vs our Machado severity 1.0: mean 0.021 ΔE2000 (protan, deutan, tritan); our Viénot/Brettel vs Chrome's Machado: 3.0–6.0 mean (different published models, as expected); achromatopsia 0.004; blur calibration within 2.5% for σ ≥ 2 px.

## Honest failures

1. **A remembered constant was wrong.** The deuteranomaly matrix at severity 0.6 I recalled (first row 0.547…) does not match the published table (0.498864…). The source site was unreachable from the sandbox, so every model table is now generated from the colour-science package, with a script to regenerate it.
2. **The browser's blur is not a Gaussian.** First comparison: blur groups failed (p99 up to 5.1 ΔE2000; edge widths 6–18% off). Cause: the SVG spec lets browsers approximate feGaussianBlur with three box blurs of whole-pixel width. Fix: large blurs are split into box widths whose variances add to the exact target (chosen in device pixels); small blurs use an explicit-kernel convolution. Blur calibration now within 2.5%.
3. **Edges and 8-bit steps.** With very wide blurs the browser and the reference treat the outside of the image differently, and the browser keeps 8 bits between filter steps (faint contour banding after the perceptual round-trip). Comparisons for spatial operations now exclude a 2σ border, recorded in the test report.
4. **My Machado "0.6" was the published 0.5 row.** Two copies (colour-science, DaltonLens) agree; they share one lineage (DaltonLens copied colour-science), so the independent check is Chrome's own emulation — which matches at 0.021 ΔE2000.

## 2 Dec 2026: M2 complete, review round 1 and fixes
- M2 finished: day slider, click-to-check, permalink, Show me where, peek, Share report (reference engine on rasterised pixels).
- Independent review 1 (`_build/REVIEW-1.md`): A3 B3 C3 D3 E3 F4 G3 H4 I4 J3, mean 3.3.
- Fixes, in four commits:
  - one WCAG-formula contrast metric for both the readout and the popover;
  - honest copy and presets: phone 1,500 nits as a best case, diffuse reflectance, lux capped at 120,000, achromatopsia labelled Approximation, Kang and Xiong references added;
  - order of operations: night light before the room veil, lens yellowing before colour vision;
  - situation chips, an active summary with Reset and Copy link, a readable phone layout;
  - report close-up view;
  - equal-lightness chart colours;
  - keyboard contrast check and named radio groups;
  - hand-computed blur checks, plus a METHODS-vs-plan text test.
- Gates and accuracy pass on `_build/passes/r1-04`. Review round 2 started.

## Review 4 fixes (pass r4-01, all gates pass, G13 now recorded as N/A)
- Blur: METHODS, the Sharpness note and README now say the 10% criterion fits only near 20/20 and the blur is a lower bound for 20/80 and worse; the property test is renamed as an implementation check, not a validation.
- Panel: time-of-day arc hidden until a time is set (thumb waits at the time whose light matches the room); readout gradient removed, so the Light row is never half-faded.
- Report: footer records each tile's device and the checks that were on; Typical tile says "No simulation"; dialog copy no longer claims "near full size".
- Sample: marker 6 stays with its link (nowrap); text-block markers sit inline, so 2 no longer grazes text.
- Contrast check popover recomputes whenever settings change; distance note uses the link's distance.
- Copy: tomsguide source, README gate count and severity wording, tritanomaly caution, warmth-readout caveat.
- Scroll cue is a small corner chip; situation chips fade at the edge on phones.

## Review 5 fixes (pass r5-01, all gates pass)
- Screenshot reports no longer show "Checks only" (checks never apply to a screenshot).
- Links are validated: unknown values fall back to defaults and numbers are clamped, so an old or edited link can't stop the app.
- Report image: tile descriptions, caveats and the footer wrap to their width.
- "No simulation" styled quietly in the dialog; time slider has aria-valuetext; chip fade clears at the end.
- Found while testing: with "Text at 200%" on, the report hung on the phone close-up (negative crop height) and every tile ignored rem-based sizes (rem resolved against the SVG root). Both fixed; a failed tile now says so instead of spinning.
- Blur caveat scope corrected to "from 20/40", range 1.25–1.6× depending on the curve; README "near full size" removed.
- Root page fix (earlier): the top-level index.html now loads the sample from docs/, so the github.io address works.

## Sumeet's redesign (pass r6-01, all gates pass)
- Situation chips removed from the preview. Above it: an "Active filters" bar, one removable pill per active setting, plus Reset and Copy link.
- Panel: four numbered section cards (1 Screen, 2 Room, 3 Eyes, 4 Checks), each with a hairline between its settings. Screens renamed Standard screen / Budget screen / Screen outdoors.
- Under the preview: a highlighted dark "Show original" button with "or hold P, or press and hold the preview" (touch devices get the press-and-hold line only).
- Report rebuilt (src/app/audit.js): 25 conditions (screens, room light, 7 colour-vision types, 3 sharpness levels, contrast sensitivity, hazy lens, 4 checks), each rated Good / Poor / Bad with a comment. Measured: WCAG contrast of every text colour after the models, CIEDE2000 between colours that carry meaning, smallest text vs acuity limit; checks measured on the real page. Thresholds are the author's and printed on the report. Screenshots: text found block by block, checks N/A. Dialog shows a preview of the exact PNG and a Download button. Runs in about 0.3 s.
- CIEDE2000 moved into src/engine/colour.js (tests import it from there).

## r7 — second redesign round
Info pop-ups replace inline notes; section subheadings kept; trust legend kept; filter pills + Show original/or hold P in one row above the preview; Copy link removed; readout meter; report as PDF via a small built-in PDF writer. Pass r7-01: G1–G14 (G13 N/A), report, media, G9 accuracy all PASS; properties and robustness PASS.

## Round 13: a new sample (pass r13-01)
Sumeet: the Ridebell sample "looks very old school"; he asked for a modern, realistic dashboard like current fintech products, for desktop, tablet and mobile. Draft pictures were shown first; he approved.
- Sprigwell, a fictional investing dashboard, replaces Ridebell. Same six planted weaknesses, now as a real fintech product would ship them.
- Found while testing: the old test server sent .svg with the wrong type (the chart was missing in tests, so a gate passed for the wrong reason, caught by looking at the README screenshot); fixed. A pulsing dot and the eye filters' 8-bit rounding on diagonal lines made fresh-page pixels differ by up to 4/255; the determinism gate now freezes animations and allows 4/255 only for the fresh-page comparison.

## Round 14
Chips restyled as readable tints (planted issue now hue-only scanning, not contrast); sticky sidebar; sample note. Pass r14-01: all pass.

## Round 15
Removed Screen outdoors and Time of day; gradient-aware text background in report and click to check; hidden text no longer counted as clipped; dark-mode link contrast. Pass r15-01: all pass.

## Round 16
Contrast readout removed; favicon and touch icon added. Pass r16-01: all pass.

## Round 17
Tagline, ink/meaningful slider tracks, preview dims with brightness (preview-only gain op), Surface moved to Screen. Pass r17-01: all pass.
