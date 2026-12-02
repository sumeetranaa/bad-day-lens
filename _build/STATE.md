# STATE — read this first when resuming

**Project:** Bad Day Lens (sumeetranaa/bad-day-lens), branch `build`. Never push to `main`.
**Sumeet's standing instruction (2 Dec 2026, overnight):** keep looping autonomously — build, test, review, fix — until the session ends; keep everything resumable.

## Where things stand
- M0 done: engine core, Ridebell sample, tool shell in the Payment Motion Studio treatment, personas (`_build/PERSONAS.md`), design spec.
- Engine done (`src/engine/`): `methods.js` (all constants + trust labels, single source) → `plan.js` (settings → ordered ops) → executed by `reference.js` (CPU ground truth) and `svg.js` (fast path). METHODS.md is generated: `node scripts/gen-methods.mjs`.
- M2 complete (see next actions). Gates + accuracy PASS on m2-02.
- Accuracy tests PASS (pass m1-01, see `_build/passes/m1-01/`): properties, CIEDE2000 vs colour-science, fast path vs reference (all 16 groups), Chrome DevTools CVD comparison (Machado 1.0 vs Chrome: 0.021 mean ΔE2000), blur calibration (≤2.5%).

## How to run everything
```bash
npm install && pip install colour-science daltonlens   # once per machine
node scripts/build.mjs                                 # builds docs/ and root index.html
node scripts/gen-methods.mjs                           # regenerates METHODS.md
node tests/properties.mjs                              # reference engine properties
node tests/ciede2000-check.mjs tests/fixtures/de2000-colour-science.json
node tests/accuracy.cjs _build/passes/<NN>             # browser: fast path, Chrome CVD, blur
```

## Next actions, in order (tick in git as you go)
1. [x] Gate harness `scripts/pass.cjs` — G1–G14 all PASS (last: `_build/passes/m2-01`).
2. [x] Upload robustness: drop, paste, picker; type/size/empty-clipboard messages; 4096 px downscale; "Back to the sample".
3. [x] pxScale passed to `svgFilter` (preview scale × devicePixelRatio).
4. [x] M2 complete: day slider, click-to-check, permalink (`#s=`, checked in G8: same settings + same pixels in a fresh page), Show me where, hold-to-peek, sticky contrast readout, **Share report** (`src/app/report.js`: 6 swappable tiles from 12 situations, reference engine on pixels — sample rasterised via SVG foreignObject in a hidden frame at device width; Copy image with download fallback; Download PNG; ~7 s for six tiles in SwiftShader; gate `report` in pass.cjs). Last full pass: `_build/passes/m2-02`, all gates + accuracy PASS.
5. [~] Review round 1 done → `_build/REVIEW-1.md` (A3 B3 C3 D3 E3 F4 G3 H4 I4 J3, mean 3.3). Fix batches (tick as done):
   - [x] R1a accuracy/honesty: one WCAG-formula contrast metric for readout + popover, threshold cited (WCAG 4.5:1) no comfort verdict; fix contrastSens + hazy copy; add Kang 2002 + full Xiong-Legge ref; achromatopsia = Approximation (per-type cvd chip); glossy/matte diffuse rho swap + specular limit; gamut sqrt(k); sun cap ~120k + range text; warmth before room veil and moved to Screen group; yellowing before cvd; chromatic-adaptation limit; Dim evening desc; Tired eyes rename; phone preset honesty; en-IN vs international digits; Chrome note in cvd cant.
   - [x] R1b tool UX: situation chips above preview + "Active: … · Reset"; Copy link; mobile default on narrow + non-sticky stage; day slider off state; readout fade edge; group-level Approximation chips; scroll cue in device screen.
   - [x] R1c report: Close-up view (default) crops the departure rows; honest title; device on every label; footer URL hidden until `PAGES_LIVE = true` in src/app/report.js (flip it once Pages is on).
   - [x] R1d sample: avatar right on mobile; marker 6 overlap; chart hues closer in lightness.
   - [x] R1e a11y: radiogroup names; keyboard click-to-check; #check focus + close.
   - [x] R1f tests: replace self-comparing formulaCheck; warmth-leaves-veil-neutral test; METHODS-vs-plan text test.
   All done; gates + accuracy PASS on `_build/passes/r1-04`. Next: review round 2 → `_build/REVIEW-2.md`.
6. [x] Debug/robustness pass (keyboard-only run, 320 px width, huge screenshots, rapid slider drags).
6b. Robustness script: `node tests/robustness.cjs <outdir>` (screenshot report, keyboard in dialog, rapid slider drags, 320 px) — PASS.
7. [x] README (live link, three real screenshots in media/, plain-words models, limits). Case-study section is a TODO.

## Open decisions / notes for Sumeet
- Repository was created **private** (the only kind this session can create). For GitHub Pages: Settings → General → Danger zone → Change visibility → Public; then Settings → Pages → branch `build`, folder `/docs` (or root: a root index.html also works).
- Fast path: one SVG-filter path serves both the live sample and screenshots (the brief also asked for WebGL2 shaders). It is proven against the reference engine by the tests; a WebGL2 path is not built yet — decide whether it is still wanted.
