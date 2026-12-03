# Methods

How Bad Day Lens models a bad day, setting by setting. This file is generated from `src/engine/methods.js`, the same data the interface reads its trust labels from, so the two cannot disagree. Every constant is either sourced or marked as an author's assumption.

Order of operations, as light travels: **SCREEN → ROOM → EYES → encode for your display**. Every step works in linear light (sRGB decoded with the IEC 61966-2-1 transfer function), in floating point. One function (`buildPlan` in `src/engine/plan.js`) turns the settings into an ordered list of operations; the reference engine (`reference.js`) and the fast SVG filter (`svg.js`) both execute that same list.

## Trust labels

| Label | Meaning |
| --- | --- |
| Standard model (filled circle) | A published, widely used model, applied as published. |
| Approximation (half circle) | A reasonable model with known gaps, or built on an author's assumption. |
| Checks only (outlined square) | Not a simulation: a real rule applied to the sample's own CSS. |

## Settings

### screen — Approximation

**Model.** Peak luminance and native contrast (black level = peak ÷ contrast), a gamut pull towards grey, and night-light warmth (Kang 2002 Planckian locus), applied in linear light to the light the screen emits.

**What this can't tell you.** Your own screen shows this. It can lift blacks and cut contrast, but it can't get brighter than your display. Gamut coverage is an area overlap, not a saturation percentage. Eyes adapt to a warm night light within minutes; this shows the unadapted colour, so warm settings look more orange than they feel.

### room — Approximation

**Model.** Ambient contrast ratio: reflected luminance E·ρ/π is added as a neutral veil, then white is re-normalised.

**What this can't tell you.** Only diffuse reflection is modelled. Mirror-like reflections of the sun or lamps in a glossy screen, often the worst part, are not. Ignores pupil adaptation. Reflectance values are assumptions.

### cvd — Standard model

**Model.** Machado (2009) for anomalous trichromacy with severity; Viénot (1999) for protanopia and deuteranopia; Brettel (1997) for tritanopia. All in linear light. Achromatopsia is shown as luminance only and is labelled an approximation.

**What this can't tell you.** People vary. A simulation shows a typical case, not what any one person sees. Achromatopsia uses daytime (cone) brightness; people with complete achromatopsia see with rods, so reds would look darker than shown. Chrome DevTools uses Machado at full severity for all three missing-cone types, so its protanopia, deuteranopia and tritanopia look a little different from these. Achromatopsia here shows only the loss of colour, not the light sensitivity and low acuity that usually come with it.

### sharpness — Approximation

**Model.** Gaussian blur sized from the acuity, the device's pixels per degree and the viewing distance.

**What this can't tell you.** Digital blur stands in for optical blur only roughly, and only up to about logMAR 1.5. The blur size comes from the author's own derivation (letters at the acuity limit keep 10% of their detail contrast), not from a published calibration. That 10% matches a typical eye only near 20/20: from 20/40 down the blur is probably too weak (by about a quarter to a half, depending on which contrast-sensitivity curve you trust), so read it as the least such a person would lose. Real defocus is not Gaussian.

### contrastSens — Approximation

**Model.** Contrast kept, as a fraction: contrast is scaled towards a local average (over about 1° of visual angle) in a gamma-2.2 perceptual space.

**What this can't tell you.** Real contrast-sensitivity loss depends on detail size in a way this single setting doesn't capture, and clinics measure it in log units, not percentages. The space and radius are author's assumptions.

### hazy — Approximation

**Model.** Veiling glare (a wide, faint scatter of light), blur, contrast loss and a slight yellowing of the lens, together.

**What this can't tell you.** Cataract-like haze varies a great deal from person to person. Every amount here is an author's assumption, and the glare spread is a short-range stand-in: real glare reaches much further from bright areas.

### day — Approximation

**Model.** A curve from 06:00 to 22:00 sets light level (log lux), screen brightness and night-light warmth for someone out by day and at home in the evening.

**What this can't tell you.** Days differ. The curve is an author's assumption, not measured light; set Light and Warmth yourself for a specific place.

### checks — Checks only

**Model.** Real CSS rules applied to the sample's own styles.

**What this can't tell you.** These work on the sample only, not on screenshots.

## Formulas

**Screen and room** (per channel, linear value *v*):

- Peak luminance at the chosen brightness: *W* = peak nits × brightness.
- Black level fraction: *b* = 1 ÷ native contrast (0 for the ideal reference screen).
- Reflected ambient luminance: *L*<sub>amb</sub> = *E* · ρ ÷ π (*E* in lux, ρ the surface reflectance).
- On-screen value: out = (*W*·(*b* + (1 − *b*)·*v*) + *L*<sub>amb</sub>) ÷ (*W* + *L*<sub>amb</sub>), so white stays at 1 on your display.
- Contrast readout: black and white are run through the same colour pipeline as the preview, then compared with the WCAG 2 contrast formula, (*L*<sub>1</sub> + 0.05) ÷ (*L*<sub>2</sub> + 0.05). Click-to-check uses the same formula on the clicked text, so the two numbers always agree. The 4.5 : 1 mark is WCAG AA for body text; WCAG does not define lighting, so it is shown as a yardstick, not a pass or fail. WCAG's 0.05 term already stands for some ambient flare; here it is added on top of the modelled reflection, so the numbers are conservative and in bright light can be well below the physical ratio (for example 9.6 : 1 against a physical 16.7 : 1 for the phone at 30,000 lux). The panel shows both. The readout uses brightness, black level and room light only: eye settings and the night-light tint are left out of it. In a dark room a warm tint costs no real contrast; with room light it costs a little (white gets dimmer while the reflection stays), which the readout does not show.
- Gamut (approximation): each colour is pulled towards its own Rec. 709 luminance, keeping a fraction √*k* of its chroma, where *k* is the preset's sRGB area coverage (area grows roughly with chroma squared). Coverage is an area overlap, not a saturation percentage, so this is only a stand-in.
- Warmth (night light): Kang et al. (2002) cubic fit of the Planckian locus gives the chromaticity of a *K*-kelvin white; converted to linear sRGB and divided by the 6500 K blackbody result (not D65; the two differ by Δuv ≈ 0.003), then scaled so the largest gain is 1. Applied to the light the screen emits, before the room's reflected light is added, so the reflected light stays neutral. Chromatic adaptation is not modelled.

**Eyes**:

- Acuity blur (**author's derivation**, not a published calibration): MAR = 10^logMAR arcmin. A letter at the acuity limit has strokes one MAR wide, a grating of 1 ÷ (2·MAR) cycles per arcmin. It counts as at threshold when a Gaussian blur keeps 10% of that contrast (the assumption). A Gaussian's MTF is exp(−2π²σ²f²), so the total blur is σ = K·MAR with K = √(2 ln 10) ÷ π ≈ 0.683. The viewer's own typical eye already gives K·1, so the simulated blur is σ = K·√(MAR² − 1) arcmin. A test checks that the code implements this formula; it does not validate the criterion itself. **Known weakness:** a fixed 10% matches a typical eye's threshold only near 30 cycles per degree (20/20). At the coarser detail that limits 20/40 to 20/200, a typical viewer can see far lower contrast, so letters at the simulated limit stay more legible than they would for that person. Independent estimates suggest the blur is too small there by about 1.25–1.35× (with the Mannos–Sakrison 1974 curve) to 1.4–1.6× (with a Movshon–Kiorpes-form curve), so read it as a lower bound. The subtraction of the viewer's own blur is also only approximate, because the preview is shown scaled and at the viewer's own distance. Converted to the simulated device's CSS px with px/degree = distance × tan(1°) ÷ 2.54 × CSS px per inch. Capped at logMAR 1.5.
- Contrast sensitivity: values are taken to a gamma-2.2 perceptual space, mixed with a local mean (Gaussian, σ = 1° of visual angle) as out = c·p + (1 − c)·mean, then returned to linear. **Author's assumption** for the space and the radius.
- Hazy lens (**author's assumptions**): veiling glare mixes 15% of a wide blur (σ = 3°); extra blur equivalent to logMAR 0.3; contrast × 0.75; yellowing gains 1, 0.96, 0.8 on R, G, B, applied before the colour-vision step (the lens filters light before it reaches the cones).
- Colour vision: Machado (2009) 3×3 matrices for protanomaly, deuteranomaly and tritanomaly, interpolated linearly between the published 0.1 severity steps; Viénot (1999) single matrices for protanopia and deuteranopia; Brettel (1997) two half-plane projections for tritanopia; achromatopsia as Rec. 709 luminance (labelled an approximation: it shows only the loss of colour). All applied to linear RGB. Machado et al. note that their tritanomaly matrices are the least validated of the three, so treat that setting with more caution.

## Constants

### Screens

| Preset | Peak (nits) | Native contrast | sRGB coverage | Sources |
| --- | --- | --- | --- | --- |
| Standard screen | 300 | ideal (∞) | full | peakNits: author's assumption; contrast: author's assumption; whiteK: srgb |
| Budget screen | 262 | 350:1 | 50% | peakNits: brief; contrast: brief; gamut: brief |
| Screen outdoors | 1500 | ideal (∞) | full | peakNits: tomsguide; contrast: author's assumption; gamut: author's assumption |

The phone preset uses a measured peak only; no published contrast or gamut measurement was found, so those are assumptions. Peak brightness is reached only outdoors with auto-brightness.

### Room light

| Preset | Lux | Source |
| --- | --- | --- |
| As you are | 0 | Author's assumption |
| Dark room | 1 | Author's assumption |
| Indoor | 300 | Author's assumption |
| Overcast | 2,000 | Brief (typical ranges: overcast 1,000–4,000; daylight 8,000–30,000; direct sun 80,000 and up). The light slider stops at 120,000 (author's assumption: roughly the clear-sky peak at ground level). |
| Daylight | 20,000 | Brief (typical ranges: overcast 1,000–4,000; daylight 8,000–30,000; direct sun 80,000 and up). The light slider stops at 120,000 (author's assumption: roughly the clear-sky peak at ground level). |
| Direct sun | 100,000 | Brief (typical ranges: overcast 1,000–4,000; daylight 8,000–30,000; direct sun 80,000 and up). The light slider stops at 120,000 (author's assumption: roughly the clear-sky peak at ground level). |

### Screen surface reflectance

| Surface | ρ | Source |
| --- | --- | --- |
| Glossy | 0.01 | Author's assumption (diffuse only; a glossy screen scatters less but mirrors bright sources, which is not modelled) |
| Matte | 0.03 | Author's assumption (diffuse only; a glossy screen scatters less but mirrors bright sources, which is not modelled) |

### Devices

| Device | Viewport (CSS px) | CSS px per inch | Viewing distance | Source |
| --- | --- | --- | --- | --- |
| Desktop | 1366 × 768 | 100 (author's assumption) | 55 cm (author's assumption) | Viewport: StatCounter India 2026 (per the brief) |
| Tablet | 820 × 1180 | 132 (author's assumption) | 40 cm (author's assumption) | Viewport by convention, not researched |
| Mobile | 360 × 800 | 140 (author's assumption) | 32 cm (author's assumption) | Viewport: StatCounter India 2026 (per the brief) |

### Sharpness presets

| Preset | logMAR |
| --- | --- |
| Typical | 0.00 |
| 20/40 | 0.30 |
| 20/80 | 0.60 |
| 20/200 | 1.00 |

## Sources

- **machado2009**: Machado, Oliveira & Fernandes (2009). A physiologically-based model for simulation of color vision deficiency. IEEE TVCG 15(6), 1291–1298. Table values via colour-science 0.4.7.
- **vienot1999**: Viénot, Brettel & Mollon (1999). Digital video colourmaps for checking the legibility of displays by dichromats. Color Research & Application 24(4), 243–252.
- **brettel1997**: Brettel, Viénot & Mollon (1997). Computerized simulation of color appearance for dichromats. JOSA A 14(10), 2647–2655.
- **srgb**: IEC 61966-2-1:1999, sRGB transfer function and Rec. 709 luminance coefficients.
- **wcag**: W3C WCAG 2.2: relative luminance, contrast ratio, success criteria 1.4.4 and 1.4.12.
- **brief**: Sumeet Rana's research brief (Dec 2026), summarising published reviews and measurements; individual reviewer measurements not re-checked from this sandbox.
- **xiongLegge2021**: Xiong, Lei, Calabrèse & Legge (2021). Simulating visibility and reading performance in low vision. Frontiers in Neuroscience 15. Digital blur as a stand-in for optical blur, valid up to roughly logMAR 1.5–2.0 (per the brief).
- **kang2002**: Kang, Moon, Hong, Lee, Cho & Kim (2002). Design of advanced color temperature control system for HDTV applications. J. Korean Physical Society 41(6), 865–871. Cubic fit of the Planckian locus.
- **statcounter**: StatCounter Global Stats, India, 2026 screen resolutions (per the brief).
- **tomsguide**: Tom's Guide lab: Pixel 9a measured at 2,076 nits (2025). The 1,500-nit figure used here for a typical phone outdoors comes from the brief and was not re-checked. https://www.tomsguide.com/phones/google-pixel-phones/google-pixel-9a-display-tested-this-blows-away-the-iphone-16e

## Limits

- Pupil adaptation is ignored: in bright light real eyes adapt, which this model does not capture.
- Chromatic adaptation is ignored: eyes adjust to a warm night light within minutes, so warm settings look more orange here than they feel.
- Only diffuse reflection is modelled. Mirror-like reflections of the sun or a lamp in a glossy screen are not.
- People vary. Every eye setting shows one typical case, not what any particular person sees.
- The preview runs on your own display. The tool can lift blacks and cut contrast; it cannot make your screen brighter than it is.
- Gamut coverage is an area overlap with sRGB, not a saturation percentage; the gamut step is a stand-in.
- No field loss (glaucoma, macular scotoma, tunnel vision) is simulated: done properly it needs eye tracking and gaze-contingent rendering.
- Digital blur stands in for optical blur only roughly, and only up to about logMAR 1.5.
- Reflectance, indoor and dark-room light levels, device sizes and viewing distances are assumptions.
- This is not a medical or diagnostic tool and does not tell anyone what condition they have.
