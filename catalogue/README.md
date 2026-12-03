# ADHK catalogue of candidate variable stars, version 1

38 candidate variable stars found in public Zwicky Transient Facility (ZTF) r-band
photometry (2018–2025). None of them is in any of the variable-star catalogues we searched.
File: `ADHK_candidates_v1.csv`, built by `scripts/build_catalogue.py`.

**Status: candidates.** No moderator or referee has verified them yet.

## Designations
`ADHK Jhhmmss.ss±ddmmss.s` gives the J2000 (ICRS) position, truncated rather than rounded,
following the IAU recommendations for naming new objects. The acronym ADHK was free in the
IAU Dictionary of Nomenclature of Celestial Objects (checked December 2026). It has not been
registered yet.

## Columns
| Column | Meaning |
|---|---|
| `designation` | ADHK name |
| `ra_deg`, `dec_deg`, `ra_hms`, `dec_dms` | Position (J2000/ICRS), from ZTF |
| `ztf_oid` | ZTF object ID (r band) |
| `gaia_dr3_source_id` | Gaia DR3 counterpart, matched within 1″ |
| `r_mag` | Median ZTF r magnitude |
| `amp_r_mag` | Amplitude of the fitted model, 5th–95th percentile (mag) |
| `period_d`, `period_sd_d` | Posterior mode and standard deviation of the period (days) |
| `posterior_prob` | Posterior probability of the top period |
| `log_bayes_factor` | Periodic model vs constant brightness (natural log) |
| `rhat` | Split R-hat across chains (≈1 means the chains agree) |
| `n_obs`, `span_d` | Number of observations and time span |
| `class` | `EA` detached eclipsing, `E` eclipsing, `EW\|PUL` contact binary or pulsator (ambiguous) |
| `scan` | Which search found it |

## Method (summary; details in `docs/` and the main README)
1. **Screen.** A Lomb–Scargle periodogram screened about 1.68 million ZTF stars. Signals were kept when
   the false-alarm probability was below 1e-10, log Bayes factor above 20, and amplitude at least 0.03 mag.
2. **Period posterior.** Each surviving signal's period posterior was sampled with Metropolis–Hastings
   (3–4 chains). The sampler mixes random-walk moves with independence jumps to periodogram peaks,
   harmonics and daily aliases, with the Hastings correction applied to the jumps.
3. **Rejections.** We removed periods tied to the day, the Moon or the seasons, and stars where light
   from a Gaia neighbour within 4″ could produce the variation.
4. **Repeatability.** The same period had to be significant independently in both halves of the data,
   and every folded light curve was inspected by eye.
5. **Catalogue search.** We searched the VSX copy on VizieR, the Gaia DR3 variability tables, the ZTF
   periodic and suspected-variable tables, ATLAS, WISE, Catalina, TESS eclipsing binaries, OGLE and
   SIMBAD (see `results/KNOWN_CHECK.md`).

## Caveats
- **Overconfident posteriors.** Probabilities from this model are overconfident: a stated 97% matched
  the catalogue period about 88% of the time in a 60,000-star validation.
- **Eclipsing periods.** For eclipsing binaries the orbital period may be twice `period_d`.
- **Unfinished checks.**
  - Only one star (ADHK J184333.95−010809.1) has been checked on the live VSX website.
  - ASAS-SN could not be searched.
  - Gaia DR4 has not been checked yet.

## Credits
- **Data:** ZTF (public data releases, via IRSA) and Gaia DR3 (ESA).
- **AI assistance:** the code and analysis were developed with AI assistance (Anthropic's Claude and
  OpenAI's ChatGPT), under the author's direction.
