# Bad Day Lens

Everyone has bad days. See how your design holds up on one.

Bad Day Lens shows a design the way it might arrive on a worse day than the one it was made on: a weaker screen, a bright room, tired or different eyes. Pick a setting on the left and the preview on the right changes straight away. It runs entirely in your browser. There is no server and no AI, and nothing you add is uploaded.

**Live:** https://sumeetranaa.github.io/bad-day-lens/

![The tool: settings on the left, the Sprigwell sample dashboard in a desktop frame on the right](media/tool.png)

## The sample design

Until you add your own screenshot, the preview shows **Sprigwell**, a fictional investing dashboard (balance, quick actions, a payment tracker, holdings, a portfolio chart and recent activity), responsive across desktop, tablet and mobile. The sidebar stays in place while the dashboard scrolls, and a line at the foot says it is a made-up sample. It is a modern, polished design with six weaknesses built in on purpose, the kind real products ship with:

1. "Completed" and "Failed" status chips: readable, but told apart at a glance only by a green or red tint.
2. Faint grey helper text ("Prices updated 2 min ago"), about 2.5 : 1.
3. A portfolio chart whose "You" and "Benchmark" lines differ only by colour.
4. Cash too low for the next SIP, shown only by a red number.
5. A thin, tiny fund disclaimer.
6. A link ("fund documents") marked only by colour.

**Show me where** outlines them. Some things are done well on purpose so the contrast teaches: big, high-contrast balances, gains and losses with an arrow and a sign, fund icons with a letter and a shape, and actions with an icon and a label.

## What it does

Settings sit in four numbered sections on the left, in the order light takes:

1. **Screen.** A standard (good-quality) screen, a budget screen or a screen outdoors, plus brightness and a night-light warmth control. The panel shows peak brightness, native contrast and sRGB coverage, and says which figures are measured and which are assumptions.
2. **Room.** The light falling on the screen, from a dark room to direct sun, with a glossy or matte surface. A **time of day** slider moves through a typical day, from waiting at the stop at dawn to bedtime in the dark. The contrast black text on white has left on this screen in this light is always shown at the foot of the panel.
3. **Eyes.** Colour vision (seven types; the three weaker-cone types have a severity slider), sharpness, contrast sensitivity and a hazy lens.
4. **Checks.** Real rules applied to the sample's own CSS: text at 200%, WCAG 1.4.12 text spacing, reduced motion and dark mode. "Show me where" outlines the six weaknesses deliberately built into the sample.

Every setting carries a trust label:

| Label | Meaning |
| --- | --- |
| ● Standard model | A published, widely used model, applied as published. |
| ◐ Approximation | A reasonable model with known gaps, or built on an author's assumption. |
| ▢ Checks only | Not a simulation: a real rule applied to the sample's own CSS. |

Other things you can do:

- **Show original.** The outline button at the top right of the preview shows the design without any filters; press it again to go back.
- **Click to check.** Click any text in the sample to see its WCAG contrast ratio on a good day and with your current settings.
- **Use your own design.** Drop, paste or pick a PNG, JPG or WebP screenshot. It is decoded on your device and never stored or sent.
- **See what is on.** At the top left of the preview, every active filter shows as a pill with a × to remove it, in one row that scrolls sideways; with two or more, Clear all goes back to a good day.
- **Learn what a setting does.** Each section card has one info icon in its top-right corner. It explains the section and every setting and type in it, and how each changes your design.
- **Get a report.** A checklist of every kind of setting (screens, room light, seven types of colour vision, three levels of sharpness, contrast sensitivity, a hazy lens and the four checks), each rated **Good**, **Poor** or **Bad** with a one-line comment on what goes wrong. It shows as a preview; download it as a PDF (A4, made on your device, pages break between rows). Ratings come from measurements: WCAG contrast of every text colour after the models, CIEDE2000 between colours that carry meaning, and the smallest text against the acuity limit. The thresholds are the author's and are printed on the report.

![Noon sun on a bus: the Sprigwell sample on a phone at full brightness in 30,000 lux of daylight](media/noon-sun.png)

![The report: every condition rated Good, Poor or Bad, with a comment](media/report.png)

## The models, in plain words

- **Colour vision** uses published matrices: Machado et al. (2009) for weaker red, green or blue cones; Viénot et al. (1999) for missing red or green cones; Brettel et al. (1997) for missing blue cones. Achromatopsia is shown as luminance only. All of these work in linear light.
- **Screen and room.** Light reflected off the screen adds to every pixel, so blacks lift and contrast falls. The screen's own black level does the same. The formula and every constant are in [METHODS.md](METHODS.md).
- **Warmth** shifts the white point along the Planckian locus (Kang et al., 2002).
- **Sharpness** blurs by an amount worked out from visual acuity (logMAR), the device's pixel density and the viewing distance. The blur scale is the author's own derivation, labelled as one, and from 20/40 down it is probably too gentle: read it as a lower bound.
- **Contrast sensitivity and hazy lens** are approximations built on stated assumptions.

[METHODS.md](METHODS.md) is generated from the same data the interface reads its labels from, so the two can't disagree.

## How it is tested

- A CPU **reference engine** is the ground truth. The fast SVG-filter path that drives the live preview is compared against it at every setting group.
- Colour differences are measured in CIEDE2000, and our implementation is checked against colour-science on 3,005 pairs.
- At full severity, our Machado matrices match Chrome DevTools' own vision-deficiency emulation, which uses the same model (mean ΔE2000 0.02 for all three types). The Viénot and Brettel models the tool uses for missing cones are different models, so they differ from Chrome by design (mean 3.0–6.0); the tests report this rather than hide it.
- 13 hard gates run in a real browser on every pass (a fourteenth, the WebGL fallback, doesn't apply: there is no WebGL path). They include:
  - no console errors;
  - no third-party requests;
  - keyboard access, and axe-core on the tool;
  - every control visibly changes the output;
  - same settings give the same pixels (exactly on the same page; within 4/255 on a freshly opened page), and the page address stays plain;
  - upload robustness;
  - the tool passing its own checks.

```bash
npm install
node scripts/build.mjs                       # builds docs/ and the root index.html
node tests/accuracy.cjs _build/passes/local  # accuracy tests
node scripts/pass.cjs _build/passes/local    # all gates, with screenshots
```

## Limits

- These are approximations, not a diagnostic or medical tool. They don't tell anyone what condition they have.
- People vary. Each eye setting shows one typical case, not what any particular person sees.
- The preview runs on your own display. It can lift blacks and cut contrast, but it can't make your screen brighter than it is.
- Pupil adaptation, field loss (such as glaucoma or tunnel vision) and anything that needs eye tracking are not simulated.
- Reflectance, indoor light levels, device sizes and viewing distances are assumptions, and are listed as such in METHODS.md.

## Publishing

GitHub Pages deploys from the `main` branch: Settings → Pages → Deploy from a branch → `main`. Either `/docs` or the root works, because the root `index.html` is the app itself.

## Case study

[How Bad Day Lens was made](_build/Bad-Day-Lens-Case-Study.pdf): the idea, the models, how accuracy was proven, the reviews and each redesign, with real screenshots.

## Licence

MIT. Third-party fonts and libraries are listed in [LICENSES.md](LICENSES.md).
