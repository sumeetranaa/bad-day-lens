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
5. [~] Independent review round 1 running → _build/REVIEW-1.md. Fix the lowest scores, rerun gates, then review round 2. Finish rule in QUALITY.md (every criterion ≥ 4, mean ≥ 4.3).
6. [x] Debug/robustness pass (keyboard-only run, 320 px width, huge screenshots, rapid slider drags).
6b. Robustness script: `node tests/robustness.cjs <outdir>` (screenshot report, keyboard in dialog, rapid slider drags, 320 px) — PASS.
7. [x] README (live link, three real screenshots in media/, plain-words models, limits). Case-study section is a TODO.

## Open decisions / notes for Sumeet
- Repository was created **private** (the only kind this session can create). For GitHub Pages: Settings → General → Danger zone → Change visibility → Public; then Settings → Pages → branch `build`, folder `/docs` (or root: a root index.html also works).
- Fast path: one SVG-filter path serves both the live sample and screenshots (the brief also asked for WebGL2 shaders). It is proven against the reference engine by the tests; a WebGL2 path is not built yet — decide whether it is still wanted.
