# Is it already known? Checks for the 38 candidates (1 Dec 2026)

| Check | Method | Coverage | Result |
|---|---|---|---|
| VSX (AAVSO) | VizieR copy B/vsx, 10" | all 38 | none |
| Gaia DR3 variability classifications | I/358/vclassre, 3" | all 38 | none |
| Gaia DR2 large-amplitude variables | J/A+A/648/A44, 3" | all 38 | none |
| ZTF periodic variables (Chen+ 2020) | table 2, 3" | all 38 | none |
| ZTF suspected variables (Chen+ 2020) | table 3, 3" | all 38 | none |
| ATLAS variables | J/AJ/156/241, 5" | all 38 | none |
| WISE variables (Chen+ 2018) | J/ApJS/237/28, 10" | all 38 | none |
| Catalina periodic variables | J/ApJS/213/9, 5" | all 38 | none |
| TESS eclipsing binaries (Prsa+ 2022) | J/ApJS/258/16, 21" | all 38 | none |
| OGLE (1.46 million variables, incl. Nov 2026 releases) | downloaded lists, 1" | all 38 | none |
| SIMBAD (any published object) | TAP, 5" | all 38 | none |
| Every VizieR catalogue, filtered for variability | VizieR-2, 2" | 34 of 38 (4 in Cygnus/Vulpecula time out: 638205100032696, 730202300007558, 730202300007779, 730202300035325) | none |

Every one of the nine VizieR tables above passed a control test (an entry of its own is found at its own position).

**Not checked by script:**

* The live VSX site: blocks automated access, so search each position by hand (10" radius).
* ASAS-SN's catalogue: its VizieR table returns nothing even unfiltered; ASAS-SN variables are in VSX, and these stars are mostly fainter than ASAS-SN's limit.

Per-star results: `results/known_check_wide.csv`.
