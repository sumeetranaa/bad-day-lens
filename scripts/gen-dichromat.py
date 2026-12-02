"""Extract Viénot (1999) and Brettel (1997) constants from DaltonLens into
linear-RGB form. Run: python3 scripts/gen-dichromat.py > /tmp/dichromat.json"""
import numpy as np, json
from daltonlens import simulate
img = (np.random.default_rng(1).random((4, 4, 3)) * 255).astype(np.uint8)
out = {}
v = simulate.Simulator_Vienot1999()
for name, D in [('protanopia', simulate.Deficiency.PROTAN), ('deuteranopia', simulate.Deficiency.DEUTAN)]:
    v.simulate_cvd(img, D, 1.0)
    out[name] = np.round(v.cvd_linear_rgb, 6).tolist()
b = simulate.Simulator_Brettel1997(); cap = {}
b.dumpPrecomputedValues = True
b._dump_brettel_data = lambda d, H1, H2, n: cap.update(H1=H1, H2=H2, n=n)
b.simulate_cvd(img, simulate.Deficiency.TRITAN, 1.0)
L, R = b.color_model.LMS_from_linearRGB, b.color_model.linearRGB_from_LMS
out['tritanopia'] = {'T1': np.round(R @ cap['H1'] @ L, 6).tolist(), 'T2': np.round(R @ cap['H2'] @ L, 6).tolist(), 'n': np.round(L.T @ cap['n'], 8).tolist()}
print(json.dumps(out))
