# REVIEW-3: independent design review and accuracy audit (pass r2-02)

Reviewer: independent agent, 2 Dec 2026. Evidence: `src/`, METHODS.md, README.md, `_build/passes/r2-02/*` (screenshots, gates.json, accuracy.json), `media/*.png`, and my own Playwright run on `docs/` (1440×900, 720×450; readout values, click-to-check, trustAudit, tab order, report timing; scratch captures in /tmp/r3).

**I checked these against the sources, and they are correct.**
- Machado 2009: the 1.0 rows of all three types match the paper. Severity is interpolated linearly between the 0.1 steps.
- Viénot 1999: the protan and deutan linear-RGB matrices match DaltonLens.
- Brettel 1997: tritan, two half-planes. The citation is correct.
- Kang 2002: all six polynomials and the breakpoints at 2222 and 4000 K. The JKPS 41(6) 865–871 citation is correct.
- Lindbloom XYZ→sRGB (D65).
- The sRGB EOTF.
- The Lambertian E·ρ/π.
- WCAG relative luminance and ratio. Large text is 24 px, or 18.66 px when bold ≥ 700.
- px/degree = d·tan 1°/2.54·ppi. My hand value is 37.80 for desktop.
- The DE2000 fixture has 3,005 pairs, as the README says.
- Chrome comparison: mean 0.021 for Machado and 3.0–6.0 for Viénot/Brettel, as the README says.
- trustAudit() returns [] for all 13 situations.
- The hazy-only readout is now 21 : 1, so eye effects are correctly excluded.

## Scores (0–5, not rounded up)

| | Score | Justification |
|---|---|---|
| A Accuracy & honesty | **3** | Colour models, light order and labels are right. But the acuity blur (unverified for 3 rounds) is far too weak to match the definition of acuity: 20/40 gives 0.3 px of blur. The readout also treats night-light warmth and brightness inconsistently. |
| B Preview realism | **4** | True CSS widths and frames. At 200 % zoom the stage is now static with a mobile default. The tablet and mobile frames are convincing. |
| C Settings panel UX | **4** | Clear light order, quiet trust chips and good situations. The day slider's off state still leaves an empty arc of about 80 px. The Light segment still ghosts under the sticky readout. |
| D Interaction delight | **4** | One-click situations stay highlighted with "Show me where" on. Peek, copy link, roving tabindex and a 6.5 s report all work. Nothing yet delights beyond that. |
| E Visual craft | **4** | Calm and coherent. Weak spots: the empty arc, the readout fade cutting into the Light segment, the half-empty mobile tile in the report, and the garish full-panel orange at 3400 K. |
| F Sample design | **4** | Believable, and the planted issues teach (deuteranomaly turns the chips olive and brown). Marker 6 now covers "T6" on the line above. |
| G Upload & report | **4** | Upload is private and robust. Trust labels are right, every tile names its device, and there are recreate steps. The mobile tile is still cut mid-row, and the image has no permalink. The headline sun tile looks almost unchanged, with no on-image note that mirror glare isn't modelled. |
| H Copy & tone | **4** | Warm, plain and honest. Minor: "No degradation: an idealised display" shows at 35 % and 3400 K. The hazy switch omits glare. The check popover doesn't say that hazy glare and contrast are excluded. "Tired eyes" stays. |
| I Performance & robustness | **4** | All gates pass, 203 KB on load, zero logs, deterministic, report in 6.5 s. |
| J Accessibility of the tool | **4** | Zoom is fixed. Radiogroups take one tab stop each. The sample is a single roving stop. Focus returns from the popover. |

**Mean 3.9** (39 / 10). This is below the finish rule: A is under 4 and the mean is under 4.3.

## REVIEW-2 issues: status
1. Report trust label for achromatopsia: **fixed**. Panel and report share `trustFor()`, and the trustAudit gate is empty.
2. Stale README media and text: **fixed**. The `media` freshness gate passes, and noon-sun.png shows 30,000 lux and 9.6 : 1. One remnant: "seven types, with severity" (severity exists only for the three anomalous types).
3. Readout includes eye effects: **fixed**, since hazy gives 21 : 1. A new inconsistency with warmth is issue 2 below.
4. WCAG 0.05 flare: **documented**. "Noon on a bus" is 30,000 lux everywhere, and the 120k cap is labelled. The wording "a little low" understates the gap (issue 2).
5. Zoom at 200 %: **fixed**. The stage is static, the default is mobile, and the G14 check is automated.
6. Report crop: **partly fixed**. Desktop tiles are clean and share one scale. The mobile tile still cuts "Seafront Loop" in half. In the dialog it is drawn at a larger scale than its neighbours.
7. Permalink on the image: **partly fixed**. There are "To recreate…" steps, but no `#s=` code.
8. Day slider off state: **partly fixed**. The ghost sun sits at dawn, but the empty arc still takes about 80 px, and about 150 px at 200 % zoom.
9. Copy that over-claims: **fixed**, except the "Tired eyes" name.
10. Chip state and keyboard noise: **fixed**.
11. Marker 6 overlap: **not fixed**. It moved: see issue 4.
12. Smaller accuracy notes: glare and 6500 K notes **fixed**. BLUR_K is still **open**.

## Prioritised remaining issues

### 1. The acuity blur is far weaker than the acuity it claims (A; drives Sharpness, Tired eyes, Without glasses)
Evidence:
- By definition, an optotype 5 × MAR tall, with strokes 1 × MAR wide, is at threshold for that acuity.
- With σ = 0.5·(MAR − 1) arcmin, σ is only 0.25 × stroke at 20/40 and 0.45 × stroke at 20/200. Threshold letters would stay crisp.
- Concretely, 14 px body text at 55 cm has an x-height of about 7 px, which is about 11′. That is right at the 20/40 threshold (10′), yet the tool applies 0.3 px of blur (`distance-note`: "Blur here: 0.3 px").
- "Tired eyes" (logMAR 0.5) gives σ ≈ 0.7 px, so that tile is almost entirely the contrast step (see `situation-tired-eyes.png`).
- The model errs in the reassuring direction: a designer would conclude 20/40 is a non-issue.

Fix: calibrate BLUR_K against a stated criterion, with no new claims needed. Render Sloan letters at 5 × MAR through `blurSigmaPx` and pick k so their legibility drops to threshold. A simple template-matching observer, or σ ≈ MAR as a starting point, would do. Alternatively, take the value Xiong et al. 2021 actually use, and quote the line. Add the calibration as an accuracy test, and keep the label until it passes.

### 2. The readout treats warmth and brightness inconsistently, and "a little low" understates (A, H)
Evidence:
- Brightness is normalised away ("brightness doesn't change contrast in this model").
- Warmth gains are max-normalised, so a 3400 K white loses about 30 % of its Y. With 1 lux and an ideal black, the readout then falls from 21 to 14 : 1 (`situation-dim-evening.png`). The drop comes only from WCAG's fixed 0.05 against a dimmer white, not from any lost contrast on the screen.
- In sun the WCAG number is far below the physical ratio. For the phone at 100,000 lux, the physical ratio (W+L)/L is 5.7 : 1, but the readout shows 4.7. On the bus the physical ratio is 16.7 : 1, but the readout shows 9.6.

Fix: either divide the simulated luminances by the simulated white's Y before applying WCAG, matching the brightness treatment, or say in the note that "night light lowers white's luminance, so the WCAG number drops". In METHODS, change "conservative (a little low)" to "lower than the physical ratio, by over 40 % in daylight (9.6 vs 16.7 : 1 on the bus)".

### 3. The report sells sun short, and the mobile tile is still cut mid-row (G, E)
Evidence:
- `report.png`: the "Noon sun on a bus" tile is barely different from Typical (9.6 : 1). The worst real effect, mirror reflection, isn't modelled, and the image doesn't say so, so a PM reading it out of context learns that sun is harmless.
- The mobile crop shows 2.5 rows and cuts "Seafront Loop" in half, in a tile that is 60 % empty.

Fix:
- Add a one-line note to any tile with lux ≥ 10,000: "Diffuse light only: reflections of the sun itself, often worse, aren't shown." Put it in the tile description or footer.
- Crop the mobile tile to whole rows (`floor(available / rowHeight)`).
- In the dialog, use the same common scale as the PNG.
- Consider "Phone in direct sun" as the default third tile, and keep the bus as a swap.

### 4. Sample marker 6 still overlaps text (F)
Evidence: in my capture `/tmp/r3/where.png` (1440, desktop), the "6" badge sits on "line T6" in the line above. `a[data-mark]::after{top:-1.1rem}` pushes it into the previous line once the link wraps. `display:inline-block` also reflows the sentence ("service changes" jumps, leaving a gap before "before").

Fix: render the badge inline, with `::before { display:inline-grid; vertical-align:middle; margin-right:.3rem }`, instead of absolutely positioned. Drop the `inline-block` and `margin-right`. Add a G5-style check that no marker's box intersects a text node's box.

### 5. Achromatopsia uses photopic (cone) luminance (A)
Complete achromatopsia means rod vision (V′(λ), which peaks near 507 nm). Reds appear much darker and blue-greens lighter than Rec. 709 Y suggests. The output matches Chrome, but the greys are not "the loss of colour only".

Fix: either use a scotopic luminance weighting derived from V′(λ) and cite it (CIE 1951 scotopic), or add to the cant text: "Greys use typical daytime brightness; with rod vision reds look darker than shown."

### 6. Click-to-check and panel copy are slightly off when Hazy lens is on (H)
- The popover says "blur and contrast sensitivity aren't included". With Hazy on, its glare and its 0.75 contrast are also excluded, while its yellowing is included. My run gave 2.5 → 2.5 : 1 for "Updated" with Hazy on.
- The Hazy switch says "Blur, lower contrast and a slight yellowing", which omits glare.
- With Reference screen at 35 % and 3400 K (Dim evening), the screen note still says "No degradation: an idealised display."

Fix:
- Change the popover to "Colour and light only: blur, glare and contrast loss aren't included."
- Add "glare" to the switch label.
- Make the reference note "An idealised panel; brightness and night light are applied on top".

### 7. The day slider's off state wastes space (C, E)
`tool-1440.png`: about 80 px of empty dashed arc, about 150 px at 200 % zoom (`/tmp/r3/z200-scrolled.png`). The "Not set" thumb sits at 06:00, so the first arrow key jumps to 06:15 dawn rather than the current light.

Fix: collapse the arc to about 24 px when the slider is off, as a single "Follow a day ▸" row. Expand it on first interaction.

### 8. The readout's top fade ghosts controls beneath it (E, J)
`tool-1440.png` and `situation-dim-evening.png`: the Light segment ("As you are / Dark room / Indoor") shows half-faded under the sticky readout. It looks broken and hides a control.

Fix: give the readout an opaque background with a 1 px top rule and no gradient, or make the panel's scroll container stop above it.

### 9. Smaller honesty and citation tidy-ups (A, H)
- The `tomsguide` source states "most cheap phones measured under 1,500 nits" as fact, from a Pixel 9a article. Add "(per the brief; not re-checked)" as the `brief` entry does.
- The METHODS formula says "Xiong & Legge 2021", but the source is Xiong, Lei, Calabrèse & Legge. Use "Xiong et al. 2021".
- README: change "Colour vision (seven types, with severity)" to "seven types; severity for the three weaker-cone types".
- README: change "14 hard gates run" to say G13 is not applicable, as gates.json does.
- The Machado tritanomaly matrices are the least validated part of that paper. A "people vary" note covers it, but a line in METHODS would help Meera.

### 10. The report image still has no exact permalink (G; Arjun)
The recreate steps help, but tiles inherit the current device and checks, so the names alone are not enough. Print a short `#s=` code (current base settings) in the footer, or "Device: desktop · checks: none".
