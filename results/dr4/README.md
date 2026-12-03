# The 38 AKDH candidates in Gaia DR4 (checked 3 Dec 2026)

Gaia DR4 was released on 2 Dec 2026. Our candidate lists were committed to this repository
before that release:

| List | First committed |
|---|---|
| Discovery scan | 27 Nov |
| Bulk scan | 28 Nov |
| Northern scan | 1 Dec |

**Method.**
1. Matched each star to `gaiadr4.gaia_source` within 3″ by position. Every match was within 0.2″.
2. Read the DR4 variability flag and class.
3. Read the DR4 periods from `vari_eclipsing_binary`, `vari_rotation_modulation` and
   `vari_short_timescale`.

Full table: `dr4_comparison.csv`. Script: `compare.py`.

## Results
- **36 of 38 are flagged VARIABLE by Gaia DR4.** The other 2 are flagged NON_VARIABLE:
  AKDH J185202.87-140959.6 and AKDH J200148.33+220005.8.
- **Gaia published a period for 23 of them.** For the 17 in Gaia's eclipsing-binary table:

  | Gaia period vs ours | Stars |
  |---|---|
  | Same | 7 |
  | Exactly twice ours | 9 |
  | Different | 1 (AKDH J205340.73+370338.2) |

  "Twice" is expected for eclipsing binaries with near-equal eclipses: the true orbital period
  is twice the period of the brightness pattern.
- **One of the 5 periods in the short-timescale table matches ours exactly** (AKDH J185225.37-132926.8).
  The others are characteristic timescales rather than full periods.
- **One period in the rotation table** is 1.2522 d against our 1.2459 d.

## What this means
- **Real variables.** Gaia, an independent space telescope with different cadence and no
  day, Moon or season effects, confirms that 36 of the 38 candidates vary.
- **Periods confirmed.** Of the 17 eclipsing-binary periods, 16 agree with our MH periods,
  either the same or the expected factor of 2.
- **Credit.** Many of these stars are now also catalogued by Gaia DR4. Our identifications are
  independent and timestamped before the release, so they should be described as
  "independently identified (before Gaia DR4)", not as sole discoveries.
- **Catalogue periods to double.** The catalogue should list 2× the MH period as the orbital
  period for the 9 eclipsing binaries where Gaia gives 2×. This includes AKDH J184333.95-010809.1:
  Gaia gives 4.8311 d, matching our own odd/even analysis (PDM second peak at 4.8312 d).
