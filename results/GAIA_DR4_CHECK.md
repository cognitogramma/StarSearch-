# Did Gaia DR4 find our 38 candidates? (3 Dec 2026)

Gaia DR4 (released 2 Dec 2026), queried on the ESA archive by `scripts/gaia_dr4_check.py`.
Every candidate has a DR4 source within 0.18". Per-star table: `results/gaia_dr4_check.csv`.

| DR4 status | Stars |
|---|---|
| Flagged VARIABLE and given a class | 27 |
| Flagged VARIABLE, no class (no type or period published) | 9 |
| NON_VARIABLE (not detected by Gaia) | 2: 592216100151082 (EW, firm), 334215100051650 (VAR, check) |

**So most of the 38 are no longer new.** 36 are in DR4's variability tables; for 27 of them Gaia also
published a type. VSX imported Gaia DR3's eclipsing binaries, so these will probably reach VSX from Gaia too.

**Agreement where both of us measured a period** (DR4 eclipsing-binary table, 17 stars):
* 13 agree with ours to better than 1e-4 relative.
* 3 are DR4 at twice our period (590202300054447, 769208300094338, 435209100016718): equal eclipses,
  where Gaia's two-Gaussian model takes the twin-star orbit 2P. Our notes already list 2P as possible.
* 1 disagrees: 730202300035325, DR4 0.4936 d vs our 1.7459 d. Our fold at 1.7459 d is a clean single
  eclipse; DR4's value looks like an alias from sparse Gaia sampling.

**Type cross-checks for our "check" stars:**
* 590202300086425: DR4 DSCT|SXPHE (0.995), supporting our DSCT:.
* 334215100045974: DR4 ECL (0.79), supporting our EW:.
* 334215100010445: DR4 ECL (0.81), not DSCT: favours the EW at 2P = 0.257 d alternative.
* 592216300003670, 769208300000139, 334215100063715: DR4 SOLARLIKE (spotted/rotating star), not our
  VAR / EW: / RRC: calls.
* 334215100010682: DR4 class "S" (short timescale).

**What is still ours to report:**
* The 2 stars DR4 did not detect as variable.
* The 9 DR4 flagged without a type or period: ZTF gives the first classification and period.
* Periods for the 27 classified stars where DR4 gave no period (10 stars), plus the one where DR4's period looks wrong.
