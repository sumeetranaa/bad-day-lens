// Bad Day Lens engine: public entry point. Pure functions, no DOM.
// Light order: SCREEN → ROOM → EYES → encode, all in linear light.

export { buildPlan, screenRoom, blurSigmaPx, pxPerDegree, warmthGains, kelvinToXy, cvdOp } from './plan.js';
export { svgFilter, blurParts } from './svg.js';
export { runPlan, simulate, simulateColour } from './reference.js';

export const SCHEMA_VERSION = 1;

// Every default is "typical", so the first view is the plain design.
export const DEFAULTS = Object.freeze({
  v: SCHEMA_VERSION,
  device: 'desktop',
  screen: { preset: 'reference', brightness: 1 },
  room: { light: 'asis', lux: 0, surface: 'glossy', kelvin: 6500, time: null },
  eyes: { cvd: 'typical', severity: 0.6, logmar: 0, distanceCm: null, contrast: 1, hazy: false },
  checks: { text200: false, spacing: false, reducedMotion: false, dark: false, where: false },
});
