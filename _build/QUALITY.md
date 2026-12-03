# Quality system (from the brief, section 11)

## Hard gates — all must pass before a milestone can finish
- **G1** Zero console errors or warnings on load and during every setting change.
- **G2** No requests to third-party hosts. Dropping, pasting or picking an image causes no network request at all (proved with Playwright's request log).
- **G3** docs/ works as plain static files.
- **G4** prefers-reduced-motion handled in the tool.
- **G5** Every control keyboard-operable with a visible focus ring; axe-core on the tool's own interface: zero serious or critical issues; sample findings match the planted list exactly.
- **G6** No horizontal scroll of the tool at 1440, 1920 and 390 widths.
- **G7** Every control changes the output (before/after pixel difference above a set threshold), for both the sample and an uploaded image.
- **G8** Determinism: same settings and image give identical bytes twice on the same page; an older settings link restores the exact settings in a fresh page (pixels within 4/255, see STATE round 13); the address stays plain.
- **G9** Accuracy tests (brief section 5) all pass, output saved.
- **G10** METHODS.md complete: every constant sourced or labelled "author's assumption"; every trust label in the interface matches it; nothing fabricated in copy or README; LICENSES.md lists third-party items.
- **G11** No real brand marks, real faces or copyrighted artwork; interface text contains none of the banned phrases.
- **G12** Upload robustness: wrong type, empty paste and very large image give designed messages, never a crash; images never stored or sent.
- **G13** Without WebGL2, the reference path still works with a short notice.
- **G14** The tool passes its own checks: usable under deuteranopia, direct sun and 200% text (evidence screenshots).

## Rubric — 0 to 5 each
0 broken · 1 poor · 2 weak or obviously generic · 3 acceptable · 4 strong, a designer would nod · 5 exceptional, a designer would share it.

- **A** Accuracy and honesty of the simulations (fidelity to sources, labels correct, METHODS completeness)
- **B** Preview realism and device fidelity (true CSS widths, scaling, responsive behaviour, frames)
- **C** Settings panel UX (grouping in light order, defaults, presets, clarity, trust labels)
- **D** Interaction delight (instant response, hold to peek, day slider, microinteractions)
- **E** Visual design craft (type, colour, spacing, coherence, no slop)
- **F** Sample design quality (genuinely good, planted issues teach)
- **G** Upload flow and report image
- **H** Copy and tone (warm, honest, respectful, no pity language)
- **I** Performance and robustness
- **J** Accessibility of the tool itself

## Finish rule
Every hard gate passes AND every applicable criterion scores ≥ 4 from the independent reviewers AND the mean ≥ 4.3. Never round up; if unsure, the lower score.

## Stop conditions
(a) milestone passed · (b) 10 passes in the milestone · (c) mean improved < 0.1 over 3 consecutive passes · (d) a blocker only Sumeet can decide.

## Budgets
Under 1 MB transferred (excluding the user's images); no request to any other host.
