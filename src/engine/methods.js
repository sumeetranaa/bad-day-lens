// The single source of truth for every model, constant and trust label.
// The interface reads trust labels from here; METHODS.md is generated from it.
// A constant is either sourced (with a reference) or marked as an author's
// assumption. Nothing in the interface may claim more than this file says.

export const TRUST = {
  standard: { label: 'Standard model', short: 'Standard', shape: 'circle' },
  approx: { label: 'Approximation', short: 'Approximation', shape: 'half' },
  checks: { label: 'Checks only', short: 'Checks only', shape: 'square' },
};

export const SOURCES = {
  machado2009: 'Machado, Oliveira & Fernandes (2009). A physiologically-based model for simulation of color vision deficiency. IEEE TVCG 15(6), 1291–1298. Table values via colour-science 0.4.7.',
  vienot1999: 'Viénot, Brettel & Mollon (1999). Digital video colourmaps for checking the legibility of displays by dichromats. Color Research & Application 24(4), 243–252.',
  brettel1997: 'Brettel, Viénot & Mollon (1997). Computerized simulation of color appearance for dichromats. JOSA A 14(10), 2647–2655.',
  srgb: 'IEC 61966-2-1:1999, sRGB transfer function and Rec. 709 luminance coefficients.',
  wcag: 'W3C WCAG 2.2: relative luminance, contrast ratio, success criteria 1.4.4 and 1.4.12.',
  brief: "Sumeet Rana's research brief (Dec 2026), summarising published reviews and measurements; individual reviewer measurements not re-checked from this sandbox.",
  xiongLegge2021: 'Xiong, Lei, Calabrèse & Legge (2021). Simulating visibility and reading performance in low vision. Frontiers in Neuroscience 15. Digital blur as a stand-in for optical blur, valid up to roughly logMAR 1.5–2.0 (per the brief).',
  kang2002: 'Kang, Moon, Hong, Lee, Cho & Kim (2002). Design of advanced color temperature control system for HDTV applications. J. Korean Physical Society 41(6), 865–871. Cubic fit of the Planckian locus.',
  statcounter: 'StatCounter Global Stats, India, 2026 screen resolutions (per the brief).',
  tomsguide: "Tom's Guide lab: Pixel 9a measured at 2,076 nits (2025). The 1,500-nit figure used here for a typical phone outdoors comes from the brief and was not re-checked. https://www.tomsguide.com/phones/google-pixel-phones/google-pixel-9a-display-tested-this-blows-away-the-iphone-16e",
  assumption: "Author's assumption.",
};

// Trust label for one setting under given settings: achromatopsia is an
// approximation even though the other colour-vision models are standard.
export function trustFor(key, s) {
  if (key === 'cvd' && s?.eyes?.cvd === 'achromatopsia') return 'approx';
  return SETTINGS[key].trust;
}

// Settings shown in the panel, in the order light travels.
export const SETTINGS = {
  screen: {
    trust: 'approx',
    model: 'Peak luminance and native contrast (black level = peak ÷ contrast), a gamut pull towards grey, and night-light warmth (Kang 2002 Planckian locus), applied in linear light to the light the screen emits.',
    cant: "Your own screen shows this. It can lift blacks and cut contrast, but it can't get brighter than your display. Gamut coverage is an area overlap, not a saturation percentage. Eyes adapt to a warm night light within minutes; this shows the unadapted colour, so warm settings look more orange than they feel.",
  },
  room: {
    trust: 'approx',
    model: 'Ambient contrast ratio: reflected luminance E·ρ/π is added as a neutral veil, then white is re-normalised.',
    cant: "Only diffuse reflection is modelled. Mirror-like reflections of the sun or lamps in a glossy screen, often the worst part, are not. Ignores pupil adaptation. Reflectance values are assumptions.",
  },
  cvd: {
    trust: 'standard',
    model: 'Machado (2009) for anomalous trichromacy with severity; Viénot (1999) for protanopia and deuteranopia; Brettel (1997) for tritanopia. All in linear light. Achromatopsia is shown as luminance only and is labelled an approximation.',
    cant: "People vary. A simulation shows a typical case, not what any one person sees. Achromatopsia uses daytime (cone) brightness; people with complete achromatopsia see with rods, so reds would look darker than shown. Chrome DevTools uses Machado at full severity for all three missing-cone types, so its protanopia, deuteranopia and tritanopia look a little different from these. Achromatopsia here shows only the loss of colour, not the light sensitivity and low acuity that usually come with it.",
  },
  sharpness: {
    trust: 'approx',
    model: 'Gaussian blur sized from the acuity, the device\'s pixels per degree and the viewing distance.',
    cant: "Digital blur stands in for optical blur only roughly, and only up to about logMAR 1.5. The blur size comes from the author's own derivation (letters at the acuity limit keep 10% of their detail contrast), not from a published calibration. That 10% matches a typical eye only near 20/20: from 20/40 down the blur is probably too weak (by about a quarter to a half, depending on which contrast-sensitivity curve you trust), so read it as the least such a person would lose. Real defocus is not Gaussian.",
  },
  contrastSens: {
    trust: 'approx',
    model: 'Contrast kept, as a fraction: contrast is scaled towards a local average (over about 1° of visual angle) in a gamma-2.2 perceptual space.',
    cant: "Real contrast-sensitivity loss depends on detail size in a way this single setting doesn't capture, and clinics measure it in log units, not percentages. The space and radius are author's assumptions.",
  },
  hazy: {
    trust: 'approx',
    model: 'Veiling glare (a wide, faint scatter of light), blur, contrast loss and a slight yellowing of the lens, together.',
    cant: "Cataract-like haze varies a great deal from person to person. Every amount here is an author's assumption, and the glare spread is a short-range stand-in: real glare reaches much further from bright areas.",
  },
  day: {
    trust: 'approx',
    model: 'A curve from 06:00 to 22:00 sets light level (log lux), screen brightness and night-light warmth for someone out by day and at home in the evening.',
    cant: "Days differ. The curve is an author's assumption, not measured light; set Light and Warmth yourself for a specific place.",
  },
  checks: {
    trust: 'checks',
    model: "Real CSS rules applied to the sample's own styles.",
    cant: "These work on the sample only, not on screenshots.",
  },
};

// Screen presets. Values from the brief's sources; the reference screen is
// an assumption that stands for "no degradation".
export const SCREENS = {
  reference: {
    name: 'Standard screen', trust: 'approx',
    peakNits: 300, contrast: Infinity, whiteK: 6500, gamut: 1,
    sources: { peakNits: 'assumption', contrast: 'assumption', whiteK: 'srgb' },
    note: 'A good-quality screen with no degradation: an idealised display.',
  },
  budget: {
    name: 'Budget screen', trust: 'approx',
    peakNits: 262, contrast: 350, whiteK: 6500, gamut: 0.5,
    sources: { peakNits: 'brief', contrast: 'brief', gamut: 'brief' },
    note: '1366 × 768 TN class, e.g. a reviewer-measured 15.6" panel: 262 nits, 350:1, about 50% sRGB coverage.',
  },
  phone: {
    name: 'Screen outdoors', trust: 'approx',
    peakNits: 1500, contrast: Infinity, whiteK: 6500, gamut: 1,
    sources: { peakNits: 'tomsguide', contrast: 'assumption', gamut: 'assumption' },
    note: "A budget phone at full outdoor brightness. 1,500 nits is a best case: per the brief, a Tom's Guide lab test found most cheap phones measure under that, and a full white screen is usually dimmer than the lab peak. Black level and gamut are assumptions.",
  },
};

// Room light presets (lux). Ranges from the brief; indoor and dark are assumptions.
export const ROOMS = {
  asis: { name: 'As you are', lux: 0, source: 'assumption', note: 'No light added: your own room is already doing this.' },
  dark: { name: 'Dark room', lux: 1, source: 'assumption' },
  indoor: { name: 'Indoor', lux: 300, source: 'assumption' },
  overcast: { name: 'Overcast', lux: 2000, source: 'brief' }, // 1,000–4,000
  daylight: { name: 'Daylight', lux: 20000, source: 'brief' }, // 8,000–30,000
  sun: { name: 'Direct sun', lux: 100000, source: 'brief' }, // brief: 80,000+; clear-sky peak at ground level is about 120,000
};

// Diffuse (Lambertian) reflectance of the screen surface (fraction).
// Assumptions. A glossy panel scatters less light diffusely than a matte one
// but mirrors bright sources (specular reflection, not modelled).
export const SURFACES = {
  glossy: { name: 'Glossy', rho: 0.01, source: 'assumption' },
  matte: { name: 'Matte', rho: 0.03, source: 'assumption' },
};
export const LUX_MAX = 120000; // slider cap: author's assumption, roughly the clear-sky peak at ground level

// Devices: viewport in CSS px; pixels per inch in CSS px and viewing distance
// are author's assumptions (used for pixels per degree).
export const DEVICES = {
  desktop: { name: 'Desktop', w: 1366, h: 768, cssPpi: 100, distanceCm: 55, source: 'statcounter' },
  tablet: { name: 'Tablet', w: 820, h: 1180, cssPpi: 132, distanceCm: 40, source: 'assumption', note: 'Tablet size by convention, not researched.' },
  mobile: { name: 'Mobile', w: 360, h: 800, cssPpi: 140, distanceCm: 32, source: 'statcounter' },
};

// Sharpness presets (logMAR). Snellen 20/x → logMAR = log10(x / 20).
export const ACUITY = {
  typical: { name: 'Typical', logmar: 0 },
  '20/40': { name: '20/40', logmar: Math.log10(2) },
  '20/80': { name: '20/80', logmar: Math.log10(4) },
  '20/200': { name: '20/200', logmar: 1 },
};
export const LOGMAR_MAX = 1.5;

// Blur model (author's derivation, not taken from a source). A letter at the
// acuity limit has strokes one MAR wide, so its critical detail is a grating
// of 1 / (2·MAR) cycles per arcmin. We call a letter "at threshold" when a
// Gaussian blur keeps 10% of that detail's contrast (the 10% criterion is the
// assumption). For a Gaussian, MTF(f) = exp(−2π²σ²f²), so threshold needs
// σ_total = K · MAR with K = √(2 ln 10) / π ≈ 0.683. The viewer's own typical
// eye (MAR 1) already contributes K · 1, so the simulated blur is
// σ = K · √(MAR² − 1) arcmin (blurs add in quadrature). Checked by a test.
export const BLUR_K = Math.sqrt(2 * Math.log(10)) / Math.PI;
export const BLUR_CRITERION = 0.1;

// Hazy lens (cataract-like) preset parts. All author's assumptions, chosen to
// combine the effects the brief names: blur, contrast loss, yellowing, glare.
export const HAZY = { logmar: 0.3, contrast: 0.75, yellow: [1, 0.96, 0.8], source: 'assumption' };
// Veiling glare: a fraction of light scattered over a wide area (wide blur).
export const GLARE = { amount: 0.15, sigmaDeg: 3, source: 'assumption' };
// Contrast sensitivity: contrast is scaled about a local mean taken over
// about one degree of visual angle, in a gamma-2.2 perceptual space.
export const CONTRAST_SIGMA_DEG = 1;

// Day curve (author's assumption): someone out and about by day, at home in
// the evening. Light is interpolated in log lux between keys.
export const DAY = {
  source: 'assumption',
  keys: [
    { t: 6, lux: 400, brightness: 0.7, kelvin: 6500, caption: 'Dawn, waiting at the stop' },
    { t: 8, lux: 4000, brightness: 1, kelvin: 6500, caption: 'Morning commute' },
    { t: 10, lux: 15000, brightness: 1, kelvin: 6500, caption: 'Mid-morning, by a window' },
    { t: 12.5, lux: 30000, brightness: 1, kelvin: 6500, caption: 'Noon, on a bus' },
    { t: 15, lux: 20000, brightness: 1, kelvin: 6500, caption: 'Afternoon, outside a café' },
    { t: 17.5, lux: 3000, brightness: 1, kelvin: 6500, caption: 'Late afternoon, clouding over' },
    { t: 19, lux: 300, brightness: 0.8, kelvin: 5000, caption: 'Evening, lights on indoors' },
    { t: 21, lux: 30, brightness: 0.5, kelvin: 3800, caption: 'Late evening, night light on' },
    { t: 22, lux: 1, brightness: 0.35, kelvin: 3400, caption: 'Bedtime, in the dark' },
  ],
};
