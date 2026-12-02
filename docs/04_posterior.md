# The distribution we sample

Metropolis–Hastings samples the **posterior distribution of the star's frequency** f, which is
one over the period, given its brightness measurements. There is one such distribution per star,
and it's one-dimensional.

**In plain words:** a curve over all possible periods that says how believable each one is given
the data. The chain spends time at each period in proportion to the curve's height. If 99% of
its steps are near 2.4156 d, that period has 99% probability.

**In maths:**

    p(f | data) ∝ p(f) · p(data | f)

- **Prior:** uniform in f, up to 10 cycles per day.
- **Model:** brightness(t) = c + Σₖ₌₁³ [aₖ sin(2πkft) + bₖ cos(2πkft)] + per-field offsets + noise.
  The noise is Gaussian, using each point's error bar with a fitted scale factor.
- **Integrating out the nuisance parameters:** the amplitudes, mean and offsets enter linearly
  and have Gaussian priors, so they can be integrated out exactly:

      log p(data | f) = −½ yᵀWy + ½ rᵀA⁻¹r − ½ log det A

  (`starsearch/model.py`). Only f is left for the chain to explore.

**Why it's hard.**
- The posterior is a field of very narrow spikes, each about 1/(time span) wide.
- Many spikes compete: daily aliases (f ± 1 c/d), half and double the period, and Moon and
  season artefacts. Our simulated star had 88 local peaks.
- A plain random walk gets trapped. We add independence jumps to the periodogram peaks,
  harmonics and aliases, with the Hastings correction so the target stays exactly this
  posterior (`starsearch/sampler.py`).

**Why MH fits.** The normalizing constant is unknown, but MH only uses the ratio
p(f′ | data) / p(f | data), so the constant cancels.
