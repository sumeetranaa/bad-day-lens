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

## Honest failures

1. **A remembered constant was wrong.** The deuteranomaly matrix at severity 0.6 I recalled (first row 0.547…) does not match the published table (0.498864…). The source site was unreachable from the sandbox, so every model table is now generated from the colour-science package, with a script to regenerate it.
