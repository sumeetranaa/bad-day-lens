# Third-party licences

Everything visual in Bad Day Lens — the Ridebell sample design (a fictional
brand), its icons, route map and chart, and the tool's icons — is made in code
in this repository. No images, icon sets or fonts are loaded from other hosts.

| Item | Use | Licence |
| --- | --- | --- |
| [esbuild](https://github.com/evanw/esbuild) | build tool only (not shipped) | MIT |
| Inter Tight (via @fontsource) | the tool's typeface, self-hosted | SIL Open Font License 1.1 |
| Manrope (via @fontsource) | the sample design's typeface, self-hosted | SIL Open Font License 1.1 |
| [axe-core](https://github.com/dequelabs/axe-core) | accessibility checks in the test scripts only (not shipped) | MPL 2.0 |
| [Playwright](https://github.com/microsoft/playwright) | screenshots and gate checks only (not shipped) | Apache 2.0 |
| [pngjs](https://github.com/pngjs/pngjs) | image comparison in the test scripts only (not shipped) | MIT |
| [colour-science](https://github.com/colour-science/colour) | source of the Machado (2009) table and the CIEDE2000 / Kang (2002) reference values; build and test time only (not shipped) | BSD-3-Clause |
| [DaltonLens](https://github.com/DaltonLens/DaltonLens-Python) | source of the Viénot (1999) and Brettel (1997) constants; build time only (not shipped) | BSD-2-Clause |

The colour-vision constants are numbers from the published papers (Machado et
al. 2009; Viénot et al. 1999; Brettel et al. 1997), extracted through the
packages above. See METHODS.md.
