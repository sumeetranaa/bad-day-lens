# REVIEW-6: independent design review and accuracy audit (pass r5-01, commit 5dbd313)

> Note: written about commit 5dbd313, before the redesign in 464ddc3 (panel cards, active filters bar, checklist report). The reviewer stopped early when a usage limit was hit, so it may be incomplete.

Reviewer: independent agent, 3 Dec 2026. Evidence:
- `src/`, METHODS.md, README.md, `_build/passes/r5-01/*` (all gates pass, G13 N/A; accuracy.json passes).
- `node tests/properties.mjs`: 25 pass, 0 fail.
- My own Playwright runs on the live site (https://sumeetranaa.github.io/bad-day-lens/) and on a local `docs/` server, at 1440×900 and 390×844. I also ran the report with checks on (text at 200 % plus dark mode), a screenshot report, five crafted permalinks, and axe at both widths and on the open report. Scratch files are in /tmp/r6.

**The served code is the reviewed code.** A fresh build of `git archive HEAD` gives byte-identical `docs/assets/app.js`, `app.css`, `docs/index.html`, the root `index.html`, the sample and METHODS.md. The live `docs/assets/app.js` is byte-identical to HEAD. The live site loads with zero console messages and zero off-origin requests at both widths. It renders the same as local (`/tmp/r6/L-1440*.png` and `L-390*.png` against the `l-*` files).

**Re-checked, and correct:**
- px/deg: desktop 55 cm × tan 1° ÷ 2.54 × 100 = 37.80. Mobile 32 cm at 140 ppi = 30.79.
- σ at logMAR 1.0 on desktop: 0.683 · √99 = 6.80′ → 4.28 px, which matches accuracy.json.
- Blur under-estimate with Mannos–Sakrison (normalised to 10 at 30 c/deg), recomputed:

  | Acuity | K(f) | Under-blur |
  |---|---|---|
  | 20/40 | 0.863 | 1.34× |
  | 20/80 | 0.896 | 1.33× |
  | 20/200 | 0.855 | 1.25× |

  The new caveat ("from 20/40 down … about a quarter to a half") and METHODS ("1.25–1.35× … to 1.4–1.6×") now state the scope and range correctly.
- Engine files are unchanged since 49fa194, apart from the `cant` string. The colour, WCAG, Kang, reflection and readout maths that REVIEW-4 and REVIEW-5 verified therefore still hold.
- The click-to-check popover on `.updated` gives 2.5 : 1 on a good day and the correct WCAG AA framing.

## Scores (0–5, not rounded up)

| | Score | Justification |
|---|---|---|
| A Accuracy & honesty | **4** | The false "Checks only" on screenshot tiles is gone, and the blur caveat's scope and range are now right. Three things hold it at 4: the blur is still a disclosed lower bound, not frequency-aware; "Budget laptop · mobile" tiles pair a laptop panel with a phone layout; and the footer's "Models and sources" link goes to a page that doesn't list them. |
| B Preview realism | **4** | Unchanged and solid: true CSS widths, convincing frames, sticky mobile preview. The blur is under-strength by design. |
| C Settings panel UX | **4** | Same two blemishes as R5: at 1440×900 the lux slider (765–787) is cut by the readout (top 776), and the arc still pops in on first touch. On first touch the time slider jumps 37 px up and lux moves 27 px down. |
| D Interaction delight | **4** | Situations, peek, the live popover and Copy link all work. The chip fade now clears at the end of the scroll. Competent, not yet delightful. |
| E Visual craft | **4** | "No simulation" is now quiet in the dialog, and PNG text wraps cleanly. New crops cut words: the text-at-200 % close-up ("Northg", "Street" clipped; the eyebrow cut at the top) and the screenshot close-up ("st, grey…", "ine"). The PNG also has a fixed ~40 px dead band above the footer. |
| F Sample design | **5** | Believable and teaching. Markers sit with their text. A designer would share it. |
| G Upload & report | **3** | R5's three defects are fixed: false labels, overflowing text, and text-at-200 % hangs. But Close-up is the default view, and for an uploaded screenshot it shows an arbitrary centre crop that cuts words. The text-at-200 % close-up shows only a clipped heading, not the planted rows. Six tiles still take 7.3–7.8 s, and there is no permalink. |
| H Copy & tone | **4** | Warm and plain, and the README leftover is fixed. The footer says "Models and sources: https://…/bad-day-lens/", but that page has no link to METHODS or the repository. |
| I Performance & robustness | **4** | Permalinks are now safe: five crafted links (unknown enums, 1e9 lux, null, an array, strings) all boot with no page errors. Report speed is unchanged. A test run without an argument wrote a stray `undefined/` folder, which is committed and publicly served. The clamp ranges don't match the sliders, and no regression test was added. |
| J Accessibility of the tool | **4** | axe is clean at 1440, at 390 and inside the open report. The time slider now has `aria-valuetext` ("Not set"; "12:30, Noon, on a bus"). Focus lands on Close. Report tiles are unlabelled `<canvas>` elements, and on first keypress the focused slider jumps 37 px as the arc appears. |

**Mean 4.0** (40 / 10). That is unchanged and still below the 4.3 finish rule. G stays at 3: R5's defects are fixed, but the default Close-up is poor for uploads, which is the main real-world path.

## REVIEW-5 issues: status
1. **Screenshot reports claim "Checks only": fixed.** With text at 200 % on and a screenshot loaded, the tiles read "No simulation / Standard model / Approximation…" and the footer reads "Checks on: none". With the sample and checks on, every tile carries "Checks only" and the footer lists "text at 200%, dark mode". These agree. This case was not added to `trustAudit`.
2. **Crafted permalink stops the app: fixed, with leftovers.** `normalise` validates enums and clamps numbers, and all five of my crafted links boot. Leftovers (see issue 6):
   - The clamps are wider than the sliders. For example, brightness 0.05 shows "5% bright" with the thumb at 20 %.
   - A link's `time` isn't reconciled with its light level.
   - No test was added to `tests/robustness.cjs`.
3. **Composite text overflows: fixed.** "Phone in direct sun" wraps to two lines with its caveat on a third (`/tmp/r6/d-shot-composite.png`). The footer wraps and the canvas grows to fit.
4. **"No simulation" unstyled: fixed** (12 px, ink-3).
5. **Frequency-aware blur: partly fixed.** The caveat's scope and range were corrected in methods.js, METHODS.md and README. The criterion itself is unchanged.
6. **Half-hidden lux row at 1440×900: not fixed.** The slider is at 765–787 and the readout top is at 776 (`/tmp/r6/l-1440.png`).
7. **Report speed: not fixed.**

   | Case | Time |
   |---|---|
   | My local run, 1440 | 7.3 s |
   | My local run, checks on | 7.8 s |
   | Live site | 7.5 s |
   | Gate (r5-01) | 8.3 s |
   | All-mobile report at 390 | 1.6 s |

   The all-mobile report is fast because it rasterises only one width. This suggests that rasterising the source, more than `simulate`, is a large share of the cost.
8. **Time slider: half fixed.** `aria-valuetext` is done. The arc still pops in and shifts the panel (`/tmp/r6/g-1440-time.png`), and its sun or moon still duplicates the thumb.
9. **README "near full size": fixed.**
10. **Nits:**
    - Chip end fade: fixed (`.at-end` sets mask to none at full scroll).
    - Left-edge fade: not done.
    - Mobile close-up tiles: still two rows.
    - Marker-overlap gate: not added.
    - Independent blur test: not added.

## Prioritised remaining issues

### 1. Close-up of an uploaded screenshot is an arbitrary centre crop (G, E)
Evidence:
- Upload a 1600×1000 screenshot whose text starts at x = 80. Open Share report; Close-up is the default view.
- Every tile shows "st, grey #999 text" and "ine": the left of each line is cut off, and the top of the first line is clipped (`/tmp/r6/d-shot-dialog.png`, `d-shot-composite.png`).
- Cause: report.js falls back to `{ x: (dev.w − 600)/2, y: min(dev.h − 369, 120) }` whenever there is no `.rows` element, which is always the case for screenshots.
- Close-up is the default view, so the first report a designer makes of their own design usually frames nothing in particular.

Fix (any one):
- (a) For screenshots, default the report to Whole screen.
- (b) Let the user pick the close-up region by dragging a 600×369 box on the preview or in the dialog, and store it in `report.ctx`.
- (c) Auto-pick the window with the most edge energy (Sobel sum over a 600×369 sliding window on a ¼-scale copy), snapped outward to whitespace so words aren't cut.

### 2. Text-at-200 % close-up shows a clipped heading, not the planted rows (G, E)
Evidence: with text at 200 % on, the R5 fallback crops from the h1 (`/tmp/r6/c-checks-composite.png`):
- "Harbour Street" and "towards Old Town and Northg…" are cut at the right edge.
- "LIVE DEPARTURES" is cut at the top.
- On the phone tile, "● LIVE" is lost entirely and "Updated 2 min ago" is cut at the bottom.
- None of the six tiles shows a status chip, which is what the close-up is for.

Fix: rasterise the hidden frame at the document's full height, capped at 3000 px, instead of one screen. Then `.rows` is always reachable and the normal row crop applies. If a fallback is still needed, make the crop width the h1's container width and start it at the container's top padding, so no glyph is cut.

### 3. Stray `undefined/` folder committed and publicly served (I, H)
Evidence:
- `git ls-files undefined` lists `shot-report.png`, `w320.png` and `w320-report.png`, all added in 5c12a1d.
- https://sumeetranaa.github.io/bad-day-lens/undefined/w320.png returns 200.
- Cause: `tests/robustness.cjs:2` does `const out = process.argv[2]` with no default.
- Related: Pages serves the whole `build` branch, so `_build/` is public too, including reviews, personas and `STATE.md`'s note on the owner's overnight instructions (https://sumeetranaa.github.io/bad-day-lens/_build/REVIEW-5.md returns 200).

Fix:
- `git rm -r undefined`.
- Default `out` to `tests/.out`, which is already gitignored, and `mkdirSync` it.
- Either accept that `_build/` is public, or publish Pages from a branch or folder that holds only the app (for example a `gh-pages` branch built from `docs/` plus the root `index.html`).

### 4. Report speed (I)
Six desktop tiles still take 7.3–8.3 s, unchanged since R3. Two suggestions:
- Time the rasterise step against `simulate` first. The all-mobile report finishes in 1.6 s, so rasterising each width may dominate.
- Then use a Worker and draw each tile as it finishes, as R5 suggested, and simulate only the crop region plus a 3σ and glare margin in close-up mode.

### 5. Blur criterion is still frequency-blind (A, B)
The disclosure is now accurate, but the fix is small and testable.
- Replace the fixed 0.1 with 1/CSF(f), using Mannos–Sakrison normalised to CSF(30) = 10, so 20/20 stays exact.
- That gives σ = √((K(f)·MAR)² − K₀²).
- Add a property test that compares K(f) with values computed by hand at 15, 7.5 and 3 c/deg (0.863, 0.896 and 0.855).

### 6. Permalink clamps don't match the controls; time isn't reconciled (I, C)
Evidence (`/tmp/r6/e-extreme.png`): `{screen:{brightness:0.05}, room:{kelvin:1667}, eyes:{contrast:0.1}}` shows these labels while each thumb sits pinned at its minimum:

| Setting | Label shown | Slider minimum |
|---|---|---|
| Brightness | "5% bright" | 0.2 |
| Night light | "1667 K" | 2700 |
| Contrast kept | "10%" | 0.3 |

Also:
- `{room:{time:99, lux:1e9}}` gives "22:00, Bedtime, in the dark" alongside 120,000 lux and a 1.7 : 1 readout.
- `{room:{time:12.5, lux:0}}` gives "12:30, Noon, on a bus" with "none added".

Fix:
- Clamp to the slider ranges: brightness 0.2–1, kelvin 2700–6500, contrast 0.3–1.
- When `time` is not null, recompute lux, light, kelvin and brightness from `dayAt(time)`, as `setTime` does.
- Add the five links above to `tests/robustness.cjs`.

### 7. Budget-laptop situations on a phone (A)
Evidence: at 390×844 the device defaults to Mobile, and the report then shows "Budget laptop: Budget laptop panel, indoor light 300 lux · mobile" (`/tmp/r6/l-390-composite.png`). That is a 262-nit laptop panel at phone width and 32 cm. On desktop, "Noon sun on a bus" forces `device: 'mobile'`, but the laptop situations don't force desktop.

Fix: give `budget` and `overcast-laptop` `p.device: 'desktop'` (screenshots keep their own device as now). Or rename them "Budget screen" if keeping the current device is intended.

### 8. Footer source link doesn't lead to the sources (H, A)
The PNG footer says "Models and sources: https://sumeetranaa.github.io/bad-day-lens/". That page shows the tool, and neither the tool nor its footer links to METHODS.md or the repository. Pages serves `METHODS.md` as raw `text/markdown`.

Fix:
- Point `PAGES_URL` for sources at https://github.com/sumeetranaa/bad-day-lens/blob/build/METHODS.md, which renders. Keep the tool URL as "Made with".
- Add a "Methods and sources" link to the site footer.

### 9. Panel: lux row cut at 1440×900, and the arc pops in (C, J)
Unchanged from R5 issues 6 and 8. The fixes stand:
- Put a mask fade on the scroller above the readout, or use a compact readout under 950 px of height.
- Reserve the arc's 70 px, or drop the arc and put the sun or moon on the thumb row. The jump also moves a focused control under a keyboard user.

### 10. Small nits
- **Composite spacing:** `LABEL = 96` is fixed, so rows without a caveat leave a ~40 px dead band, and the bottom row sits far above the footer. Size LABEL from the tallest label in each row.
- **Description mismatch:** in screenshot mode the dialog's description omits the device ("Phone at full brightness…") while the PNG says "· desktop". Show the same string in both places.
- **Tile labels:** report tile canvases have no `role="img"` or `aria-label`. Label them with the tile's name and description.
- **Chip strip:** the left-edge fade is still missing on the 390 chip strip once it is scrolled.
- **Still open:** no marker-overlap gate, and no independent blur check.
- **Test gaps:** add the screenshot-with-checks case to `trustAudit`, and add bad permalinks to the robustness test.
