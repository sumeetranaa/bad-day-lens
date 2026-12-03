# REVIEW-5: independent design review and accuracy audit (pass r4-01, commit 49fa194)

Reviewer: independent agent, 3 Dec 2026. Evidence: `src/`, METHODS.md, README.md, `_build/passes/r4-01/*` (screenshots, gates.json, accuracy.json), `node tests/properties.mjs` (all pass), and my own Playwright runs on `docs/` at 1440×900 and 390×844 (scratch in /tmp/r5). I confirmed that `docs/assets/app.js`, `app.css` and the sample are byte-identical to a fresh build of `src/`, so the served app is the reviewed code.

**Re-checked, and correct:**
- px/deg: 37.80 desktop, 30.79 mobile.
- 20/200 blur: 0.683·√99 = 6.80′, which is 4.28 px.
- Phone at 30,000 lux, glossy: physical (1500 + 95.5)/95.5 = 16.7 : 1; WCAG 9.56 : 1.
- Reference screen at 30,000 lux: physical 4.14 : 1; WCAG 3.60 : 1. The panel shows "3.6 : 1" and "(4.1 : 1)".
- Readout without warmth at 19:00: the panel shows 19 : 1, and with warmth it is 16.9 : 1. METHODS now discloses this gap ("costs a little"), which is about 11 %, so the wording is fair.
- Distance note with `distanceCm: 20`: it now prints "Assumes 20 cm".
- Colour, WCAG and Kang maths are unchanged since REVIEW-4, which verified them.

**Blur, re-checked against a second CSF.** REVIEW-4's 1.4–1.6× under-blur came from a Movshon–Kiorpes-form CSF. I repeated it with Mannos–Sakrison (1974), normalised to 10 at 30 c/deg, so retained contrast = 1/CSF(f) and K(f) = √(2 ln CSF)/π:

| Acuity | K(f) | Under-blur |
|---|---|---|
| 20/40 (15 c/deg) | 0.863 | 1.34× |
| 20/80 (7.5 c/deg) | 0.896 | 1.33× |
| 20/200 (3 c/deg) | 0.855 | 1.25× |

So the under-blur is about 1.25–1.6× depending on the CSF, and **20/40 is already affected**. The new cant text says "for 20/80 and worse" and "perhaps by half again", and METHODS says "1.4–1.6×". Both are slightly off in scope and range, though in the honest direction. The lower-bound framing is now clear and repeated in METHODS, the panel and README. That was the substance of REVIEW-4 issue 1(a).

## Scores (0–5, not rounded up)

| | Score | Justification |
|---|---|---|
| A Accuracy & honesty | **4** | The maths is right and the blur is now honestly called a lower bound. But screenshot reports carry a false "Checks only" label (issue 1), and the blur caveat's scope (20/80+) and range are slightly off. |
| B Preview realism | **4** | Unchanged and solid: true CSS widths, sticky mobile preview, convincing frames. Blur is still under-strength by design. |
| C Settings panel UX | **4** | The dead arc is gone ("Not set" is now one tidy row with the thumb parked at the matching time). At 1440×900 the lux slider row is still cut in half by the sticky readout, and the arc pops in on first touch and shifts the panel about 80 px. |
| D Interaction delight | **4** | The popover now follows keyboard changes (verified: 15.6 → 4.1 : 1 after arrowing Light to Daylight). Situations, peek and the copy link all work. Competent, not yet delightful. |
| E Visual craft | **4** | The hero is cleaner: no ghost gradient and no void arc, and the "More ↓" corner chip is quiet. New blemishes: "No simulation" renders as unstyled 16 px ink in the dialog, and long tile descriptions run into the next tile in the PNG. |
| F Sample design | **5** | Believable, and the planted issues teach. Markers 2 and 6 now sit inline and stay with their text at 1440 desktop and on mobile (one client rect each). A designer would share it. |
| G Upload & report | **3** | The footer now records devices and checks, and Typical is labelled. But a screenshot report puts "Checks only" on every tile while the footer says "Checks on: none". Long descriptions overflow. There is still no permalink, and it still takes 6–8 s. |
| H Copy & tone | **4** | Warm and plain. The fixes landed (tomsguide, gate count, severity, tritanomaly). README:34 still says the close-up is "near full size". |
| I Performance & robustness | **4** (barely) | All gates pass and there are zero console logs at both widths. A permalink with an unknown enum value (`device: "watch"`) throws and the app never becomes ready. Lux is unclamped from the hash. The report takes 6.3–6.6 s (mine) and 8.3 s (gate). |
| J Accessibility of the tool | **4** | axe is clean at 1440 and 390, the radiogroups are one stop each, and focus is visible. The time slider has no `aria-valuetext`: it announces "22" while the UI says "Not set", and "12.5" for 12:30. |

**Mean 4.0** (40 / 10). This is still below the 4.3 finish rule. F reaches 5; G drops to 3 because of new report defects.

## REVIEW-4 issues: status
1. **Blur criterion ignores frequency: partly fixed.** The 1(a) disclosure is done everywhere, and the test is renamed honestly. The criterion itself (1b) and an independent validation (1c) are not done. The caveat's scope should start at 20/40, not 20/80 (see above).
2. **Panel blemishes: partly fixed.**
   - The arc void is fixed.
   - The fade gradient is removed. But at 1440×900 the lux slider (y 765–787) still sits half under the readout (top 776), now as a hard cut. `scroll-padding-bottom` does not help the initial view.
3. **Report reproducibility and "near full size": mostly fixed.** The footer has devices and checks, and the dialog copy is changed. README:34 still says "near full size". The footer contradicts the tiles in screenshot mode (new issue 1).
4. **Unsourced or over-stated lines: fixed.** tomsguide, README gates and severity, G13 → `na`, tritanomaly caution.
5. **Sample markers: fixed.** The suggested overlap gate was not added.
6. **Stale popover: fixed** (verified with keyboard changes to Light).
7. **Distance note: fixed.**
8. **Warmth readout: fixed by disclosure** (METHODS qualifies it; 19 vs 16.9 : 1 at 19:00).
9. **Report speed: not fixed.** 6.3–6.6 s in my run, 8.3 s in the gate run.
10. **Craft nits: mostly fixed.**
    - The scroll cue is now a corner chip.
    - Typical is labelled "No simulation", but unstyled in the dialog (new issue 3).
    - Chips fade at 390, but the mask also fades the last chip when scrolled fully right, and there is no left fade, so the first visible chip is hard-cut (`/tmp/r5/c-390-room.png`: "…vening").

## Prioritised remaining issues

### 1. Screenshot reports claim "Checks only" while the footer says "Checks on: none" (A, G)
Evidence:
- Turn on Text at 200 %, add a screenshot, then Share report. Every tile, Typical included, shows "▢ Checks only", and the PNG footer says "Checks on: none" (`/tmp/r5/b-report-shot.png`).
- Cause: main.js:495 computes `checksOn` from `S.checks` (still true, only the switches are disabled), and main.js:507 stores it.
- The footer (main.js:547) correctly ignores checks for screenshots.

Fix: `const checksOn = !report.ctx.shot && Object.entries(S.checks).some(...)`. Add this case to `trustAudit`.

### 2. A crafted or old permalink can stop the app from starting (I)
Evidence: `#s=` with `{v:1, device:"watch", screen:{preset:"nope"}, eyes:{cvd:"martian"}}` gives the pageerror "Cannot read properties of undefined (reading 'h')", and `__bdl.ready` never becomes true. `normalise` (main.js:335) merges shapes but validates no values. `room.lux: 1e9` is also accepted.

Fix:
- In `normalise`, fall back to the default for any enum not in DEVICES, SCREENS, ROOMS, SURFACES or the CVD list.
- Clamp the numbers: brightness 0.2–1, lux 0–LUX_MAX, kelvin 2700–6500, logmar 0–1.5, contrast 0.3–1, severity 0.1–1, time null or 6–22.
- Add this to tests/robustness.cjs.

### 3. Composite PNG text overflows its tile (G, E)
Evidence: swap tile 1 to "Phone in direct sun". Its description "…(100,000 lux; a worst case) · mobile" runs into tile 2's "Budget laptop…" ("mobilBudget", `/tmp/r5/b-report-long.png`). report.js:188 calls `fillText` with no width limit. The footer (report.js:204) has the same risk; with the longest swaps it already reaches about 89 % of the width.

Fix: wrap the description to TW with a `measureText` loop (two lines max, LABEL height +18), or ellipsize. Wrap the footer onto two lines when it exceeds `W − 2M`.

### 4. "No simulation" is unstyled in the dialog (E)
Evidence: `report-dialog.png` and `/tmp/r5/c-390-report.png`. Computed style is 16 px, rgb(17,17,16), weight 400: larger and darker than the tile's own title text. main.js:497 uses `.muted`, but app.css:181 styles only `.check .muted`.

Fix: add `.tile .chips .muted { font-size: 11px; color: var(--ink-3); }`, or render it as a quiet `.trust`-shaped chip without an icon so it matches the PNG.

### 5. Make the blur criterion frequency-aware (A, B)
The disclosure is honest, but the fix is small and would lift B and A.
- In `blurSigmaPx`, replace the fixed 0.1 with 1/CSF(f) for f = 30/MAR c/deg. Use a cited CSF (Mannos–Sakrison 1974, or Barten 1999 with its parameters stated), normalised so CSF(30) = 10, which keeps 20/20 exact.
- That gives σ = √((K(f)·MAR)² − K₀²) arcmin.
- With Mannos–Sakrison this blurs about 1.25–1.34× more from 20/40 to 20/200.
- Until then, change the caveat to "from about 20/40 on … roughly a quarter to a half too weak" (methods.js:53, METHODS.md:39 and :79), since both CSFs put 20/40 at 1.3× or more.

### 6. The hero shot still has a half-hidden row (C, E)
Evidence:
- At 1440×900 the default panel ends with the lux slider cut through by the sticky readout: slider 765–787, readout top 776. See `tool-1440.png` and `/tmp/r5/a-1440.png`.
- The same happens with "logMAR 0.00" when scrolled (`/tmp/r5/a-where-desktop.png`).

Fix: add a short fade on the *panel's* scrolling content (`mask-image` on the scroller's last 24 px, above the readout), not on the readout. Or make the readout compact (one line plus band, about 64 px) at heights under 950 px, so whole settings end above it.

### 7. Report speed (I)
6.3–6.6 s for six tiles in my run, 8.3 s in the gate run; unchanged from R4. Profile `simulate` on 1366×768 (≈1 M px × 6). Move it to a Worker, transfer the ImageData, and draw tiles as they finish. Simulate only the crop region in close-up mode, plus a blur margin of 3σ and the glare radius. That alone cuts the work by about 5×.

### 8. Time-of-day slider polish (C, J)
- No `aria-valuetext` (no match in `src/`). Set `aria-valuetext` to "Not set" or to "12:30, Noon, on a bus" in `syncDay`.
- When first touched, the 70-px arc appears below the slider and pushes the rest of the panel down mid-drag (`/tmp/r5/a-day-on.png`). The arc's sun also duplicates the slider thumb. Either reserve its height, or drop the arc and draw a small sun or moon on the thumb row.

### 9. README leftover (H)
README.md:34 says "The close-up view shows part of the design near full size." Match the dialog copy: "shows one part of the design, larger than the whole-screen view."

### 10. Small nits
- Situation chips at 390: the mask fades the last 15 % even at the end of the scroll, so "Hazy lens" is never fully legible, and the left edge is a hard cut. Toggle classes for start and end masks from `scrollLeft`.
- Close-up mobile tiles show only two rows at about half the size of the desktop tiles (shared scale). It's honest, but consider widening the mobile crop to three rows, or stating "phone shown at the same scale" on the tile.
- No gate checks that marker badges don't intersect text (suggested in R4).
- Tests: the property test is now honestly named, but there is still no independent check of the blur (R4 1c).
