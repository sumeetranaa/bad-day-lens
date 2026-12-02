// Dichromat models, in LINEAR RGB (sRGB primaries, D65).
// Extracted programmatically from DaltonLens 0.1 (Nicolas Burrus), whose
// implementations follow the published papers:
//  - Viénot, Brettel & Mollon (1999): protanopia and deuteranopia, one 3×3 matrix.
//  - Brettel, Viénot & Mollon (1997): tritanopia, two half-plane projections
//    (anchors 485 nm and 660 nm, RGB white as neutral). Re-expressed here as two
//    linear-RGB matrices and a separating plane: use T2 where dot(rgb, n) < 0,
//    otherwise T1. Verified against DaltonLens: max abs difference 1.4e-15.
// LMS model: Smith & Pokorny (1975) cone fundamentals for sRGB (DaltonLens default).
// Regenerate with scripts/gen-dichromat.py; do not edit by hand.

export const VIENOT_1999 = {
  protanopia: [[0.108889, 0.891111, 0.0], [0.108889, 0.891111, 0.0], [0.004471, -0.004471, 1.0]],
  deuteranopia: [[0.290305, 0.709695, 0.0], [0.290305, 0.709695, -0.0], [-0.021974, 0.021974, 1.0]],
};

export const BRETTEL_1997 = {
  tritanopia: { T1: [[1.013542, 0.142682, -0.156224], [-0.011805, 0.875612, 0.136194], [0.077073, 0.812081, 0.110847]], T2: [[0.93337, 0.19999, -0.13336], [0.058087, 0.825652, 0.116261], [-0.379228, 1.13825, 0.240978]], n: [0.03960095, -0.0283072, -0.01129375] },
};

// Achromatopsia: luminance only (Rec. 709 / sRGB coefficients on linear RGB).
export const ACHROMATOPSIA = [[0.2126, 0.7152, 0.0722], [0.2126, 0.7152, 0.0722], [0.2126, 0.7152, 0.0722]];
