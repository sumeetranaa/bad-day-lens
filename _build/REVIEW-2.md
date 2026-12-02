# REVIEW-2: independent design review and accuracy audit (pass r1-04)

Reviewer: independent agent, 2 Dec 2026. Evidence: `src/`, METHODS.md, README.md, `_build/passes/r1-04/*`, and my own Playwright runs on `docs/` (1440×900, 390×844, 720×450 as a stand-in for 200 % zoom, report dialog, keyboard check, readout numbers).

**Verified against sources, correct:** Machado 2009 tables (1.0 rows of all three types match the paper), Viénot 1999 / Brettel 1997 matrices (Smith–Pokorny via DaltonLens, tritan anchors 485/660 nm), Kang 2002 (all six polynomials and ranges), Lindbloom XYZ→sRGB, the sRGB transfer function, E·ρ/π, WCAG relative luminance and ratio, WCAG large text (24 px, or 18.66 px bold), the 10–90 % edge width of a Gaussian step (2.563σ), and the hand values for px/degree and σ (37.796 and 2.8347 for desktop at logMAR 1). The chart hues are now equal in lightness (L* 56.0 vs 57.8, my calculation).

## Scores (0–5, not rounded up)

| | Score | Justification |
|---|---|---|
| A Accuracy & honesty | **3** | The maths and light order are now right, but the report labels achromatopsia "Standard model". The readout mixes eye effects in. Noon-on-a-bus is 100,000 lux in one place and 30,000 in another. The README images show figures the project has withdrawn. |
| B Preview realism | **4** | True CSS widths, a mobile default under 700 px, scale 0.89 at 390, a scroll cue, and the avatar is fixed. At 200 % zoom the desktop preview shrinks to a 100 px strip. |
| C Settings panel UX | **4** | Situation chips, the Active line, Reset, Copy link, the night light under Screen, and quiet Approximation chips are all good. The day slider's "Not set" state still parks the thumb at 12:00 under an empty arc. |
| D Interaction delight | **4** | One-click situations, peek, copy link, keyboard check and swappable tiles. The report takes 10.9 s (it was about 7 s). A chip un-highlights when "Show me where" is turned on. |
| E Visual craft | **4** | Calm and coherent at 1440 and 390. Weak spots: the large empty arc when the day is off, the Light segment ghosting under the sticky readout, and a stray button edge at the top of every desktop close-up tile. |
| F Sample design | **4** | Believable, and the planted issues now teach (the chart fails under deuteranomaly as intended). Marker 6 still sits on top of the words "changes before". |
| G Upload & report | **3** | Upload is solid and private. The close-up helps. But the achromatopsia trust label is wrong, the mobile tile is cropped at a different scale and cuts off mid-row, there's still no permalink on the image, and it takes 11 s. |
| H Copy & tone | **4** | Warm, plain and pity-free, with honest "can't tell you" notes. Weaker spots: "Tired eyes" as a name for 20/63 acuity, the brightness note leaning on eye adaptation that Limits says isn't modelled, and "70 % contrast sensitivity" used as if it were a unit. |
| I Performance & robustness | **4** | All gates pass, output is deterministic, there are no console logs, and drift and light-order property tests now exist. The report got slower, and sample focus stops add 34 tab stops. |
| J Accessibility of the tool | **3** | Radiogroups are named, keyboard click-to-check works and focus returns on Esc. But at 720×450 (1440 at 200 % zoom) the sticky stage takes 58 vh and leaves about 190 px for controls, and the preview is a sliver. |

**Mean 3.7.** Below the finish rule (every criterion ≥ 4 and mean ≥ 4.3). A, G and J are below 4.

## REVIEW-1 issues: status
1. Two contrast metrics. **Fixed**: one WCAG-formula metric, and the comfort verdict is gone. Residual problems are in issues 3 and 4 below.
2. METHODS vs code contradictions. **Fixed**, and `properties.mjs` now guards against drift.
3. Generous labels and presets:
   - Lux cap, glossy ρ and gamut √k: **fixed**.
   - Achromatopsia: **fixed in the panel, still wrong in the report** (issue 1 below).
   - Phone 1,500 nits: **partly fixed**. The note calls it a best case, but it's still the only phone preset and the default for "Noon sun on a bus".
4. Physical order. **Fixed**: warmth comes before the veil, yellowing before CVD, and chromatic adaptation is listed in Limits.
5. Situations and active summary. **Fixed.**
6. Mobile at 390 px. **Fixed.** A new zoom problem is issue 5.
7. Report:
   - Crop, title, hidden URL and device names: **fixed**.
   - Permalink on the image: **open**.
8. "Tired eyes":
   - Kang and Xiong are now fully cited: **fixed**.
   - The name stays, with "Assumed:" in front: **partly fixed**.
   - BLUR_K is still UNVERIFIED (labelled as such).
9. Kang citation, lux formatting and the Chrome note. **Fixed.**
10. Panel friction:
    - Copy link and quiet chips: **fixed**.
    - Day-slider off state: **partly fixed** (sun hidden, thumb still at 12:00).
    - Readout overlap: **partly fixed**.
11. Hidden content. The scroll cue is **fixed**. Scrolling to a marker from its list item is **open**.
12. Sample polish. Avatar and chart: **fixed**. Marker 6 overlap: **open** (my `where-deut` capture).
13. Accessibility. Names, keyboard check and close control: **fixed**.
14. Tests that prove less than they claim. **Fixed**: hand values, warmth neutrality and drift tests.

## Prioritised remaining issues

### 1. The report shows the wrong trust label for achromatopsia (A, G; breaks G10's intent)
Evidence: in my run I swapped tile 1 to Achromatopsia and its chip read **"Standard model"**. The panel shows "Approximation" for the same setting (`main.js:138`). The cause is that `report.js` `trustOf()` maps `keys:['cvd']` straight to `SETTINGS.cvd.trust`.
Fix: compute trust per situation through the same function the panel uses, for example `trustFor(key, settings)` exported from `methods.js` and used in both `main.js` and `report.js`. Add a gate that renders every SITUATION and compares its chips with the panel chips for the same settings.

### 2. The README's images and text are stale and show withdrawn claims (A, H; G10 "nothing fabricated in README")
Evidence:
- `media/noon-sun.png` shows **1700 nits**, "Above the usual 5 : 1 rule of thumb for **comfortable reading**", the old 5.5 : 1 readout and the misaligned avatar. All of these were removed from the tool.
- README "What it does" (item 2) says warmth is a Room control, but it now lives under Screen.
- "Share a report. Get six bad days" is wrong: the default is one typical tile and five bad ones.

Fix: regenerate `media/*.png` from the current build as part of `scripts/build.mjs` or `pass.cjs`, and add a gate that fails if `media/` is older than `docs/assets/app.js`. Update the README text.

### 3. The readout says "on this screen in this light" but includes eye effects (A)
Evidence: with Hazy lens on and nothing else (my `hazy.png`), the readout says **20 : 1, "Down from 21 : 1. Every colour pair loses contrast too"**. The drop comes only from lens yellowing lowering white's luminance, while the visible haze (glare, contrast loss) isn't counted. Full-severity Machado CVD can shift it as well. `simulateColour` runs all colour ops, including `lens yellowing` and `cvdOp`.
Fix: compute the readout from SCREEN and ROOM ops only (stop before the first eye op, or pass a flag to `simulateColour`). Keep eye ops for click-to-check, where the popover already says what's excluded.

### 4. WCAG's +0.05 flare is added on top of a modelled veil, and noon-on-a-bus is inconsistent (A)
- WCAG's 0.05 already stands for ambient flare. Adding it to luminances that already include E·ρ/π counts room light twice, so every "with these settings" number is low. This matters most in the dark: a budget laptop at 1 lux reads 19 : 1 although its panel is 350 : 1. METHODS calls it a yardstick but doesn't name the double count. Fix: say so in METHODS → Formulas ("WCAG's 0.05 term already assumes some flare; here it is added to the modelled reflection, so values are conservative"). Or show the physical ratio (W+L)/(Wb+L) alongside it.
- "Noon sun on a bus" is **100,000 lux** in SITUATIONS (`report.js:21`) and **30,000 lux** in the day curve's "Noon, on a bus" (`methods.js:151`). Full direct sun at normal incidence on a screen inside a bus (behind tinted glass, at a tilt) is a worst case presented as the headline. Fix: use one value. Either about 30,000 lux "on a bus, by the window", or rename the situation "Phone in direct sun" and state that illuminance on a tilted screen is lower (assumption).
- "Clear-sky sun at ground level peaks at about 120,000" is stated as fact with no source. Cite one (for example a photometry handbook) or mark it "author's assumption".

### 5. At 200 % browser zoom the tool is barely usable (J, B)
Evidence: `zoom200.png` (720×450 CSS px, which is what 1440×900 at 200 % gives). The sticky stage takes 58 vh, the device stays Desktop (the mobile default only triggers under 700 px), and the preview is about a 100 px strip while controls get about 190 px. G14's "200 % text" proves the *sample* reflows, not the tool.
Fix: below about 520 px of height, make the stage non-sticky (or add a collapse toggle), and use `innerWidth < 900` for the mobile-device default. Add a 720×450 capture to G6/G14.

### 6. The report crops are inconsistent (G)
Evidence: `report.png`. The noon-bus mobile tile is cropped at about 2× the magnification of the desktop tiles and cuts "8 min" off mid-row. Every desktop tile has a stray rounded border at the top (the "Plan a journey" button's bottom edge).
Fix: crop the same rows (`.rows`) on every device at the same CSS-px scale, padded by whole rows, and start the crop at `.rows` top minus a few px so it clears the button.

### 7. There's still no permalink on the report image (G; Arjun persona)
Fix: print the `#s=` short code, or "Settings: <situation names>", in the footer. With `PAGES_LIVE` false, print "Open with: bad-day-lens #s=…" so the image can be reproduced.

### 8. The day slider's off state still reads as noon (C, E)
Evidence: `tool-1440.png`. The thumb sits at 12:00 under an empty dashed arc, beside "Not set". Fix: hide the thumb (`opacity:0` until focus or hover), or place it at the left with a muted track. Put a faint "Drag the sun" ghost dot on the arc so the 80 px empty area has a purpose.

### 9. Copy that claims more than the model does (H, A)
- `main.js:123`: "in the dark, eyes adapt to a dimmer screen". Limits says pupil adaptation is ignored. The true reason is that the preview is relative to white. Fix: "With no light on the screen, brightness doesn't change contrast in this model."
- "Tired eyes" means logMAR 0.5 (20/63), which no source ties to tiredness. Fix: rename it "Slightly blurry, low contrast" and keep "Assumed".
- "70 % contrast sensitivity" isn't a clinical unit (clinics use log CS). Fix: label the slider "Contrast kept" and the summary "70 % contrast kept".
- The phone note's "a review lab found most cheap phones measure under that" cites a Pixel 9a article (a mid-range phone), and the URL wasn't re-checked. Fix: quote the exact line, or mark it "per the brief".

### 10. Situation chip state and keyboard noise (D, J)
- Turning on "Show me where" un-highlights the active situation chip, because `settingsFor` forces `where:false` (`report.js:49`) and `same()` compares it. Fix: ignore `checks.where` in `same()`.
- `wireSample` makes 34 sample elements focusable, so keyboard users crossing the preview face 34 stops. Fix: make the sample one tab stop (a roving tabindex, with arrow keys moving between text items), or turn it on only in a "Check contrast" mode.

### 11. Sample marker 6 still overlaps text (F)
Evidence: `where-deut.png`, where the "6" badge covers "changes before". Fix: for inline marks, place the badge above-left (`top:-1.1rem; left:-.4rem`), or add `margin-right` to the link while "where" is on.

### 12. Smaller accuracy notes (A)
- Glare is a 3° Gaussian. Real veiling glare falls off roughly as 1/θ² over tens of degrees (CIE disability glare). Add to the hazy note: "glare spread is a short-range stand-in".
- The warmth reference is the 6500 K Planckian point, not D65 (Δuv ≈ 0.003). That's harmless, but METHODS should say "relative to a 6500 K blackbody".
- BLUR_K is still UNVERIFIED. Either verify it against Xiong et al. 2021, or keep the warning but show it in the UI only when blur is above 0.
