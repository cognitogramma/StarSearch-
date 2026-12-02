# Catalogue of new variable-star candidates (draft VSX entries)

37 stars that passed every "is it known?" check (`results/KNOWN_CHECK.md`), measured from their
ZTF DR24 r-band light curves by `scripts/catalogue_entries.py`. ZTF 435209100016718 has its own, fuller
package in `results/vsx_submission/`.

**Confidence.** `firm`: the type and period are clear from the folded light curve. `check`: look again
before submitting (the note says why). A colon after a type (`EW:`) is VSX's mark for an uncertain type.

**Before submitting any star to VSX** (your AAVSO account, your decision):

1. Search the live VSX at the position, 10 arcsec radius (the site blocks scripts, so it is not done here).
2. Look at `figs/<oid>.png`: left is the fold at P, right at 2P.
3. Use the row below for the form. Epochs are HJD (UTC) of minimum light for binaries and of maximum for pulsators.
   Magnitudes are ZTF r; the range is the binned folded profile (single points go deeper).

| Name | Position (J2000) | Gaia DR3 | Type | Period (d) | Epoch HJD | Range (r) | Confidence | Note |
|---|---|---|---|---|---|---|---|---|
| ZTF J185234.73-134613.4 (ZTF 334215100027073) | 18:52:34.73 -13:46:13.42 | 4102127662464891392 | EW | 0.345482 +/- 2e-06 | 2458720.7628 (min) | 19.17 - 19.99 | firm | contact-binary shape, equal minima |
| ZTF J185254.83-140632.0 (ZTF 334215100092022) | 18:52:54.83 -14:06:32.04 | 4101924497665305472 | EA | 1.185365 +/- 3e-05 | 2458722.4620 (min) | 16.45 - 16.69 | firm | one eclipse per cycle at P, no secondary seen; if the two stars are twins the orbit is 2P |
| ZTF J185352.18-134750.0 (ZTF 334215100028718) | 18:53:52.18 -13:47:50.02 | 4102312242985027328 | EW | 0.276232 +/- 2e-06 | 2458720.5912 (min) | 18.92 - 19.63 | firm | contact-binary shape; minima slightly unequal at 2P |
| ZTF J185359.41-135314.0 (ZTF 334215100080983) | 18:53:59.41 -13:53:14.02 | 4102309219315719936 | EA | 1.841086 +/- 2e-05 | 2458723.1106 (min) | 16.07 - 16.69 | firm | primary 0.5 mag, secondary 0.2 mag at phase 0.5 of 2P; flat maxima |
| ZTF J191613.74+153930.2 (ZTF 590202300104967) | 19:16:13.74 +15:39:30.23 | 4320979615168557696 | EA | 5.431525 +/- 0.0003 | 2459322.2928 (min) | 17.25 - 17.87 | firm | primary 0.5 mag and shallow secondary at phase 0.5 of P: P is the orbit (automatic test wrongly chose 2P) |
| ZTF J191702.89+155443.6 (ZTF 590202300054447) | 19:17:02.89 +15:54:43.58 | 4320990197968599808 | EA | 1.407597 +/- 5e-05 | 2459321.5761 (min) | 18.11 - 18.44 | firm | one eclipse per cycle at P, no secondary seen; if the two stars are twins the orbit is 2P |
| ZTF J191717.31+152848.8 (ZTF 590202300075235) | 19:17:17.31 +15:28:48.75 | 4320958827525090304 | EA | 3.809060 +/- 8e-05 | 2459320.2323 (min) | 18.00 - 18.40 | firm | one eclipse per cycle at P, no secondary seen; if the two stars are twins the orbit is 2P |
| ZTF J191815.56+153522.3 (ZTF 590202300027577) | 19:18:15.56 +15:35:22.33 | 4320779224818476416 | EA | 1.773155 +/- 5e-05 | 2459324.0864 (min) | 18.23 - 18.51 | firm | one eclipse per cycle at P, no secondary seen; if the two stars are twins the orbit is 2P |
| ZTF J191831.49+252708.0 (ZTF 638205100032696) | 19:18:31.49 +25:27:08.00 | 2023915892711426304 | EA | 2.334415 +/- 4e-05 | 2458779.8410 (min) | 18.68 - 19.13 | firm | one eclipse per cycle at 2P, no secondary seen |
| ZTF J191858.92+160118.0 (ZTF 590202300049414) | 19:18:58.92 +16:01:17.96 | 4321077604786004608 | EA | 2.232262 +/- 3e-05 | 2459327.1120 (min) | 17.39 - 17.57 | firm | unequal eclipses at 2P; maxima slightly curved (EB also possible) |
| ZTF J195809.94+210356.9 (ZTF 592216300083263) | 19:58:09.94 +21:03:56.86 | 1826787240435267712 | EA | 5.698038 +/- 9e-05 | 2458844.0407 (min) | 17.55 - 17.93 | firm | secondary eclipse slightly off phase 0.5: possibly eccentric orbit |
| ZTF J200057.91+212850.5 (ZTF 592216300019555) | 20:00:57.91 +21:28:50.55 | 1826915019967990144 | EA | 3.199708 +/- 6e-05 | 2458802.6210 (min) | 17.77 - 18.18 | firm | one eclipse per cycle at 2P, no secondary seen |
| ZTF J200148.33+220005.9 (ZTF 592216100151082) | 20:01:48.33 +22:00:05.85 | 1826969411440461824 | EW | 0.250746 +/- 1e-06 | 2458771.6755 (min) | 18.50 - 18.83 | firm | classic contact-binary shape, equal minima |
| ZTF J205250.92+365554.9 (ZTF 730202300065858) | 20:52:50.92 +36:55:54.92 | 1870860614245121152 | EA | 2.185600 +/- 2e-05 | 2459033.0473 (min) | 19.08 - 19.88 | firm | unequal eclipses at 2P, flat maxima |
| ZTF J205306.55+373313.3 (ZTF 730202300007558) | 20:53:06.55 +37:33:13.33 | 1872394944064106496 | EA | 1.240868 +/- 3e-05 | 2459063.3982 (min) | 19.21 - 19.48 | firm | one eclipse per cycle at P, no secondary seen; if the two stars are twins the orbit is 2P |
| ZTF J205308.01+373258.1 (ZTF 730202300007779) | 20:53:08.01 +37:32:58.13 | 1872395051450716416 | EW | 0.591850 +/- 3e-06 | 2459062.6446 (min) | 19.10 - 19.40 | firm | near-equal minima at 2P |
| ZTF J205340.74+370338.3 (ZTF 730202300035325) | 20:53:40.74 +37:03:38.26 | 1870867928574358528 | EA | 1.745884 +/- 3e-05 | 2459057.3336 (min) | 18.07 - 18.34 | firm | one eclipse per cycle at P, no secondary seen; if the two stars are twins the orbit is 2P |
| ZTF J210749.89+463834.1 (ZTF 769208300090541) | 21:07:49.89 +46:38:34.09 | 2164358303958931584 | EW | 0.538421 +/- 4e-06 | 2459027.1486 (min) | 19.26 - 19.90 | firm | slightly unequal minima at 2P |
| ZTF J210803.44+462230.0 (ZTF 769208300110882) | 21:08:03.44 +46:22:29.99 | 2164334939317648256 | EA | 0.768715 +/- 1e-05 | 2459026.8951 (min) | 19.18 - 19.53 | firm | one eclipse per cycle at P, no secondary seen; if the two stars are twins the orbit is 2P |
| ZTF J210835.71+460850.4 (ZTF 769208300027975) | 21:08:35.71 +46:08:50.41 | 2164282055374505472 | EA | 3.123298 +/- 7e-05 | 2458739.8111 (min) | 17.58 - 17.91 | firm | one eclipse per cycle at P, no secondary seen; if the two stars are twins the orbit is 2P |
| ZTF J210844.83+464123.0 (ZTF 769208300000062) | 21:08:44.83 +46:41:23.01 | 2164347824236026496 | EA | 1.181194 +/- 2e-05 | 2458466.3620 (min) | 16.89 - 17.12 | firm | one eclipse per cycle at P, no secondary seen; if the two stars are twins the orbit is 2P |
| ZTF J210942.74+463824.1 (ZTF 769208300003103) | 21:09:42.74 +46:38:24.11 | 2164320336442962048 | EA | 3.913288 +/- 0.0003 | 2458741.2781 (min) | 16.09 - 16.28 | firm | one eclipse per cycle at P, no secondary seen; if the two stars are twins the orbit is 2P |
| ZTF J211051.31+461059.1 (ZTF 769208300027329) | 21:10:51.31 +46:10:59.12 | 2164108646090297856 | EA | 2.582829 +/- 9e-05 | 2458466.9525 (min) | 17.57 - 18.01 | firm | primary 0.40 mag, secondary 0.15 mag at phase 0.5 of 2P; flat maxima |
| ZTF J211134.12+463000.5 (ZTF 769208300094338) | 21:11:34.12 +46:30:00.47 | 2164306798706805376 | EA | 1.896852 +/- 6e-05 | 2458793.6616 (min) | 17.20 - 17.89 | firm | one eclipse per cycle at P, no secondary seen; if the two stars are twins the orbit is 2P |
| ZTF J211153.66+463223.1 (ZTF 769208300047484) | 21:11:53.66 +46:32:23.07 | 2164307653378611840 | EA | 1.700961 +/- 3e-05 | 2458740.9226 (min) | 17.71 - 18.05 | firm | only one eclipse per cycle at 2P; the P fold splits the eclipse |
| ZTF J185202.88-140959.7 (ZTF 334215100051650) | 18:52:02.88 -14:09:59.70 | 4101923088916350848 | VAR | 0.461546 +/- 2e-05 | 2458320.8419 (min) | 16.59 - 16.75 | check | only 496 points with large phase gaps; a single dip per cycle, possibly an eclipse; needs more data |
| ZTF J185225.38-132926.9 (ZTF 334215100010445) | 18:52:25.38 -13:29:26.88 | 4102521876036461568 | DSCT: | 0.128480 +/- 6e-07 | 2459733.9959 (max) | 18.33 - 18.59 | check | fast rise; EW at 2P = 0.257 d not excluded |
| ZTF J185300.92-135210.5 (ZTF 334215100033082) | 18:53:00.92 -13:52:10.48 | 4102122989538982656 | EW: | 0.891455 +/- 2e-06 | 2458722.8277 (min) | 18.71 - 19.06 | check | low amplitude (0.1 mag) and noisy; minima may be unequal |
| ZTF J185334.29-132942.7 (ZTF 334215100010682) | 18:53:34.29 -13:29:42.72 | 4102524792320019840 | EA | 1.027860 +/- 8e-06 | 2458722.8224 (min) | 17.35 - 17.55 | check | eclipses may alternate in depth at 2P = 1.0279 d (0.15 vs 0.07 mag) |
| ZTF J185345.20-133218.0 (ZTF 334215100063715) | 18:53:45.20 -13:32:17.96 | 4102512702022205952 | RRC: | 0.346112 +/- 3e-06 | 2458722.7654 (max) | 15.79 - 15.91 | check | 0.1 mag, sharp maximum; small amplitude for RRc (blend?) |
| ZTF J185404.26-140440.4 (ZTF 334215100045974) | 18:54:04.26 -14:04:40.41 | 4101916384428335744 | EW: | 0.237581 +/- 1e-06 | 2458722.6955 (min) | 18.11 - 18.31 | check | near-sinusoidal, equal minima; ellipsoidal (ELL) or a pulsator at P = 0.119 d also possible |
| ZTF J191646.89+151457.1 (ZTF 590202300086425) | 19:16:46.89 +15:14:57.06 | 4320743460685040256 | DSCT: | 0.199103 +/- 2e-06 | 2459359.9389 (max) | 17.41 - 17.58 | check | asymmetric (fast rise); 0.199 d is at the DSCT/RRC boundary; amplitude 0.12 mag |
| ZTF J191911.35+253711.6 (ZTF 638205100060896) | 19:19:11.35 +25:37:11.65 | 2023924761837255168 | RRAB: | 0.785019 +/- 1e-05 | 2458775.0270 (max) | 18.29 - 18.47 | check | sharp maximum and fast rise suggest RRab, but 0.1 mag is small for RRab (blend?) |
| ZTF J195945.67+212135.5 (ZTF 592216300136260) | 19:59:45.67 +21:21:35.47 | 1826822111241348992 | EW: | 1.219162 +/- 4e-06 | 2458847.1605 (min) | 18.41 - 18.62 | check | broad equal minima at 2P = 1.219 d, small amplitude; ellipsoidal (ELL) also possible |
| ZTF J200047.56+214544.2 (ZTF 592216300003670) | 20:00:47.56 +21:45:44.15 | 1826940858495118208 | VAR | 1.245955 +/- 7e-05 | 2458874.4317 (min) | 17.66 - 17.87 | check | 1.246 d too long for RR Lyrae; fast rise suggests a BL Her Cepheid (CWB), but EB/ELL at 2P = 2.49 d not excluded |
| ZTF J210849.88+464120.4 (ZTF 769208300000139) | 21:08:49.88 +46:41:20.41 | 2164347652437348096 | EW: | 0.748217 +/- 1e-05 | 2458466.4777 (min) | 17.01 - 17.16 | check | noisy profile; maybe a pulsator at P = 0.374 d |
| ZTF J211136.45+464300.2 (ZTF 769208300000127) | 21:11:36.45 +46:43:00.18 | 2164313636294911872 | EA | 1.152661 +/- 2e-05 | 2458466.8276 (min) | 17.86 - 18.22 | check | at 2P the eclipses may differ in depth (orbit 2.3053 d); not significant by the automatic test |

Columns of `catalogue.csv` also include the automatic suggestion, the shape measures (rise fraction,
fraction of the cycle near maximum, half-vs-half test at 2P), PDM theta at P and 2P, Gaia G, BP-RP,
parallax and RUWE, and the share of light from Gaia neighbours (`neighbour_light`).
