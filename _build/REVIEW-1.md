# REVIEW-1: independent design review and accuracy audit (pass m2-02)

Reviewer: independent agent, 2 Dec 2026. Evidence: source in `src/`, METHODS.md, `_build/passes/m2-02/*`, `_build/passes/m2-noon.png`, `m2-where.png`, plus my own runs (`__bdl.check`, 390 px and 1440 px captures, `screenRoom`/`warmthGains`/`blurSigmaPx` numbers computed with the engine).
I checked these against the sources and they are correct: the Machado 2009 tables (protanomaly 1.0 and tritanomaly 1.0 rows match the published table), the Viénot 1999 and Brettel 1997 matrices (Smith–Pokorny, DaltonLens), Kang 2002 (all six polynomials and their ranges), Lindbloom's XYZ→sRGB matrix, the sRGB transfer function, E·ρ/π, WCAG relative luminance, and WCAG's large-text thresholds (24 px, or 18.66 px bold). The problems are elsewhere: the words around the formulas, what the formulas are applied to, and one metric that contradicts another.

## Scores (0–5, not rounded up)

| | Score | Justification |
|---|---|---|
| A Accuracy & honesty | **3** | The maths is right, but METHODS and the UI contradict the code twice (contrast sensitivity, glare). Two readouts disagree. Kang 2002 isn't cited. Some labels and presets are too generous. |
| B Preview realism | **3** | True CSS widths and good frames. But content below the fold can't be seen and has no scroll cue, the 390 px tool shows a 0.25× unreadable preview, and the sample's mobile header is misaligned. |
| C Settings panel UX | **3** | Light order and trust chips are right, but nothing shows what is active (Eyes and Checks sit below the fold), the named situations are only in the report, and Warmth is filed under Room. |
| D Interaction delight | **3** | Peek, the sun/moon arc and click-to-check are lovely. But you can't flip between situations, there's no copy-link, and the day slider's "off" state looks like 12:00. |
| E Visual craft | **3** | Desktop is restrained and coherent, a 4 on its own. The 390 px layout (sticky 60vh stage, tiny preview, wrapped button) and the sticky readout clipping controls pull it down. |
| F Sample design | **4** | Ridebell is believable and well made, and the planted issues teach. Small bugs: the avatar's position on mobile, marker 6 colliding with text, issue 5 hidden below the fold. |
| G Upload & report | **3** | Upload is solid and private. In the report, the effects are invisible at thumbnail scale, the footer URL is not live yet, and there's no permalink and no device on the desktop tiles. |
| H Copy & tone | **4** | Warm, plain and pity-free ("Everyone has bad days"). A few overclaims: "comfortable reading", "expect squinting", and "Tired eyes" stated as 20/40. |
| I Performance & robustness | **4** | Deterministic, every gate passes, the fast path matches the reference engine. Six tiles take about 7 s. Some "accuracy" checks only compare the formula with itself (C.formulaCheck). |
| J Accessibility of the tool | **3** | axe is clean and focus rings show. But six radiogroups have no names, click-to-check can't be reached by keyboard, and the popover is role=dialog without focus management. |

Mean 3.3. Nothing scores below 3, but only F, H and I reach 4. Below the finish rule.

## Prioritised issues

### 1. The two contrast numbers disagree, and the headline situation reads "comfortable" (A, C, H)
Evidence: `situation-noon-sun-on-a-bus.png` and my run, with phone outdoors at 30,000 lux.
- The readout says **5.5 : 1**, "Above the usual 5 : 1 rule of thumb for comfortable reading". That is the luminance ratio of white to black with no flare term (`screenRoom().contrastRatio`).
- At the same moment, click-to-check gives black-on-white about 4.5 : 1, the H1 15.6 → **4.0 : 1**, and "Updated" 2.5 → 1.9. The WCAG +0.05 flare term is added on top of a veil that already models flare.
- The design is visibly washed out, yet the panel says "comfortable".
- The "5 : 1 rule of thumb" has no source and isn't labelled as an assumption (`main.js:145`). "Expect squinting" is a claim about people that the model can't make.

Fix: use one metric. Either show the WCAG-formula ratio of the design's own darkest text on its background under these settings, or rename the readout "screen white : black under this light" and drop the comfort verdict. If a threshold stays, cite it (for example the ISO 9241-303 minimum) or mark it "author's assumption". In the popover, say "WCAG's 4.5 : 1 applies to the colours themselves; under this light the ratio drops to X". Don't say "falls short of WCAG AA" for a viewing condition WCAG doesn't define.

### 2. METHODS and the UI contradict the code (A; G10 passes only because it checks label names)
- `methods.js` SETTINGS.contrastSens says "Contrast scaled towards mid-grey in linear light", and its "can't tell you" note says "a single, global reduction". The code (`plan.js` localContrast) mixes with a **local** mean (σ = 1°) in a **gamma-2.2** space, which is what METHODS → Formulas says. Both copy strings are wrong.
- SETTINGS.hazy's "can't tell you" note says "Veiling glare is not modelled yet". But `plan.js` adds a `glare` op (GLARE 15 %, σ 3°), METHODS → Formulas describes it, and the report tile says "Glare, blur…".

Fix: correct both strings, then add a gate test that greps each op label in `buildPlan` against the SETTINGS text so the two can't drift apart again.

### 3. Trust labels and presets more generous than the evidence (A)
- **Achromatopsia is labelled "Standard model".** Photopic Rec. 709 luminance isn't a standard model of rod monochromacy, which runs on scotopic V′(λ) and usually comes with light sensitivity and low acuity. Fix: give each CVD type its own trust label, with achromatopsia as Approximation. Say that it shows hue loss only.
- **The phone preset is a best case presented as typical.** "A budget OLED phone at full outdoor brightness: 1,700 nits" is a peak lab figure. Peaks like this are usually measured at low APL, and full-screen white is lower. The project's own unused `tomsguide` source says "most cheap phones measured under 1,500 nits".
  - The PhoneArena URL slug ("Move over Pixel and Galaxy…") suggests the article is about a different phone from the Galaxy A36 it's cited for. Re-verify it before shipping.
  - Fix: add a "typical budget phone" preset (about 800–1,000 nits full-field, sourced) as the default for "Noon sun on a bus", and relabel the current preset "Bright phone (best case)".
- **Direct sun range "80,000–200,000 lux".** Solar illuminance at ground level peaks at roughly 100,000–130,000 lux, so 200,000 is physically too high. The lux slider also goes to 10^5.3 ≈ 200,000. Fix: cap at about 120,000 and correct the range text.
- **Glossy ρ = 0.04 used as Lambertian diffuse reflectance.** About 4 % is the specular Fresnel reflection of glass, not diffuse. Glossy panels usually have lower diffuse reflectance than matte ones, so the glossy > matte veil is probably backwards. Fix: model diffuse ρ (for example glossy about 0.5–1 %, matte about 2–4 %, both assumptions) and say in "can't tell you" that specular reflections of bright sources aren't modelled.
- **Gamut stand-in is too strong.** With k = 0.5 sRGB area coverage the code pulls chroma 50 % towards grey. Area scales roughly with chroma², so √k ≈ 0.71 is the closer stand-in. Better still, map through a typical 45 %-NTSC panel's primaries. It's already labelled Approximation, but the size of the effect is overstated.

### 4. Physical order breaks the "as light travels" promise (A)
- Warmth (the night light) is applied **after** the room veil (`buildPlan`), so it tints the reflected ambient light too. A night light changes only the light the screen emits. Fix: apply the warmth gains in SCREEN, before the affine screen + room step, and move the Warmth control into the Screen group (it is a screen setting).
- Lens yellowing is applied **after** the CVD step. The lens filters light before the cones, and Brettel's tritanopia is non-linear, so the order changes the result. Fix: put the yellowing straight after glare and blur, before `cvdOp`.
- Chromatic adaptation isn't modelled, and Limits doesn't say so. At 3400 K the blue gain is 0.24, so the "Dim evening" tile turns saturated orange (`report.png`), while real eyes adapt to a night light within minutes. Fix: add this to Limits and to the Light "can't tell you" note, or offer an "adapted" view (von Kries towards the new white).
- The "Dim evening" tile says "35 % brightness", but in a dark room (1 lux) brightness has no visible effect (contrast 8,248 : 1; white is renormalised). Fix: drop it from the description or explain it ("brightness has no effect in the dark: eyes adapt").

### 5. Users can't see what's active, and situations aren't in the tool (C, D)
Evidence: `situation-tired-eyes.png` and `situation-deuteranomaly.png`. The visible panel is identical to the defaults, because Eyes is below the fold at 1440×900. Priya's job ("flip through a few situations", PERSONAS.md) needs situations, but the twelve SITUATIONS exist only inside the report dialog.

Fix: put a row of situation chips above the preview (Typical, Noon sun on a bus, Budget laptop, Dim evening, Deuteranomaly, Tired eyes…), each restoring its full settings. Add an "Active: Phone outdoors · 30,000 lux · deuteranomaly 0.6 · Reset" summary line under the preview.

### 6. Mobile 390 px is not usable (B, E, J)
Evidence: `tool-390.png` and my capture `m390-eyes`. The sticky stage takes 60vh, but the default Desktop device renders at about 0.25× (sample text about 3 px), leaving about 40 % of the screen for controls. "Show original" wraps onto two lines.

Fix: below 900 px, default the device to Mobile, make the stage non-sticky (or about 45vh with a collapse toggle), and keep the button label on one line ("Original").

### 7. The share report doesn't make the weakness obvious (G; Arjun persona)
Evidence: `report.png`.
- Every tile is the whole page at about 0.33×. "Tired eyes" and "Budget laptop" look almost the same as "Typical", the chips are about 6 px tall, and the mobile tile wastes two-thirds of its width.
- The footer URL (sumeetranaa.github.io) won't be live while the repo is private (STATE.md).
- No permalink, and desktop tiles don't name their device.
- The title says "6 bad days", but one tile is "Typical".

Fix:
- Offer a crop: default to the region the user is looking at (or the departures card) at 1:1, or let them drag a crop box.
- Put the `#s=` permalink (or a short code) in the footer.
- Title it "Typical and 5 bad days".
- Hide the URL until Pages is live.

### 8. Contradictions in the sharpness and "tired" framing (A, H)
- "Tired eyes" = logMAR 0.3 gives σ = 0.31 px on desktop (my run), which is invisible, so the tile shows only contrast loss. Calling it "tired" also implies tiredness costs 20/40 acuity, which has no source. Fix: rename it "Slightly blurry, lower contrast", or label the mapping an author's assumption.
- BLUR_K is still "UNVERIFIED". The cited source `xiongLegge2021` has no title or journal. Fix: give the full reference (Xiong, Lei, Calabrèse & Legge 2021, Frontiers in Neuroscience) and either verify the constant or keep the warning visible in the UI (it is there, good).
- Sanity check: requiring the letter frequency to fall to about 10 % MTF gives σ ≈ 0.68·MAR, the same order as 0.5·(MAR−1). So the constant is plausible, not wrong.

### 9. Missing or broken sources (A, G10)
- Kang et al. (2002) is used for warmth (METHODS → Formulas) but isn't in SOURCES. Add: Kang, Moon, Hong, Lee, Cho & Kim (2002), J. Korean Physical Society 41(6), 865–871.
- The Room table formats lux with `en-IN` ("1,00,000"), but its range column uses international grouping ("80,000–200,000"). Pick one style (`gen-methods.mjs:41`, `main.js:113`).
- Viénot vs Chrome DevTools differs by mean ΔE 3.8 (p99 14), and Brettel by 6 (p99 21) (accuracy.json B). Designers will compare with DevTools. Add one line to the CVD "can't tell you" note explaining that Chrome uses Machado at full severity.

### 10. Panel friction (C, D, E)
- The sticky readout covers controls with a hard edge: a half-hidden slider thumb shows above it (`tool-1440.png` y≈775). Add a top fade or shadow, or reserve the space.
- The day slider's "off" state puts the thumb at 12:00 and the arc dot mid-sky while the label says "Drag to set". Use a neutral, distinct off state (for example the thumb hidden until focus, or the caption "Not set").
- Eight identical "Approximation" chips are noise. Show the chip at group level, or show only the icon with the label on hover/focus, and keep the full text for Standard and Checks.
- There's no "Copy link" action. The permalink only lives silently in the URL bar (Arjun and Rahul need it). Add a "Copy link" button next to Share report.

### 11. Desktop preview hides content with no cue (B, F)
Evidence: `tool-1440.png` and `m2-where.png`. The 768 px desktop viewport cuts "Add money" in half and hides planted issue 5 (thin fine print). Scrollbars are hidden on purpose, so nothing signals that the page scrolls. Fix: add a bottom fade or "scroll for more" cue in the device screen. With "Show me where" on, scroll to a marker when its list item is clicked.

### 12. Sample polish (F)
- At 360 px the "AN" avatar sits right next to "Ridebell" instead of on the right (`device-mobile.png`, `situation-noon-sun-on-a-bus.png`). Use `margin-left:auto` on `.me` when the tabs are hidden.
- Marker 6 overlaps the word "see", and the dashed outline breaks across the line wrap (`m2-where.png`). Outline with `box-decoration-break: clone` and offset the badge.
- The chart's orange and teal also differ in lightness, so under deuteranomaly they stay distinguishable (`situation-deuteranomaly.png`, ochre vs slate). Issue 3 teaches less than claimed. Make the two hues closer in lightness so the lesson holds under simulation.

### 13. Accessibility of the tool (J)
- `seg()` and `list()` emit `role="radiogroup"` with no accessible name (Screen, Light, Surface, Sharpness, Colour vision). Add `aria-labelledby` pointing to the setting name.
- Click-to-check needs a pointer inside the iframe. Give keyboard users a way in: for example a "Check contrast" mode where Tab through the sample plus Enter runs `checkElement`, and move focus into `#check` with Escape to close.
- `#check` is role="dialog" but takes no focus and has no close control.
- The "P to peek" shortcut fires on any focused non-input, including buttons. That's fine, but say so in the hint.

### 14. Tests that prove less than they claim (I)
`accuracy.json` C.formulaCheck compares `blurSigmaPx` with the same formula (expected = actual). Replace it with an independent hand-computed value, or drop it from the "accuracy" label. There's no test that warmth leaves the ambient veil neutral, or that METHODS text matches the plan (see 2, 4).

## What is genuinely good (keep it)
- One plan, two executors. Reference vs fast path ΔE2000 p99 ≤ 1.4.
- Machado, Viénot and Brettel are extracted programmatically and verified.
- Honest "can't tell you" notes everywhere, and "not a medical tool" shown three times.
- No pity language, and no field-loss gimmicks.
- The upload never leaves the device.
- The 120 ms peek cross-fade, and the calm, coherent desktop visual system.
