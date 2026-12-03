import nbformat as nbf
nb = nbf.v4.new_notebook(); C = []
md = lambda s: C.append(nbf.v4.new_markdown_cell(s.strip()))
code = lambda s: C.append(nbf.v4.new_code_cell(s.strip()))

md("""
# Live demo: recovering a star's period with Metropolis–Hastings

**Run it:** *Kernel → Restart & Run All*. The whole notebook takes well under a minute.

**The idea.** Metropolis–Hastings samples any distribution $p(x) = C\\,\\phi(x)$ when we can
(1) propose random steps and (2) compute $\\phi(x)$, even though the constant $C$ is unknown.
Here $x$ is the **frequency** $f$ of a simulated star (cycles per day; period $P = 1/f$), and
$\\phi(f) = $ prior $\\times$ likelihood.
""")
code("""
import numpy as np
import matplotlib.pyplot as plt
from matplotlib import animation
from IPython.display import HTML
plt.rcParams.update({"figure.dpi": 110, "axes.spines.top": False, "axes.spines.right": False})
""")
md("""
## 1. Make a synthetic star — *change these numbers live*
A weak signal seen from the ground: one short visit per night on 40 of 90 nights.
""")
code("""
TRUE_PERIOD = 2.7    # days
N_NIGHTS    = 40     # nights observed (out of 90)
AMPLITUDE   = 0.45   # size of the brightness wave
NOISE       = 0.5    # measurement noise (same units)
SEED        = 12     # change for a different random star (try 2: an alias wins)

rng = np.random.default_rng(SEED)
F_TRUE = 1 / TRUE_PERIOD
nights = np.sort(rng.choice(90, N_NIGHTS, replace=False))
t = nights + rng.uniform(0, 0.25, N_NIGHTS)                  # time of each snapshot (days)
sigma = np.full(N_NIGHTS, NOISE)
y = AMPLITUDE * np.sin(2 * np.pi * F_TRUE * t + 0.8) + 10 + rng.normal(0, NOISE, N_NIGHTS)

fig, ax = plt.subplots(1, 2, figsize=(12, 3.4))
ax[0].errorbar(t, y, sigma, fmt="o", ms=4, color="#2a78d6", ecolor="#ccc"); ax[0].set(xlabel="time (days)", ylabel="brightness", title="What the telescope gives us")
ph = (t * F_TRUE) % 1
ax[1].errorbar(np.r_[ph, ph + 1], np.r_[y, y], np.r_[sigma, sigma], fmt="o", ms=4, color="#eb6834", ecolor="#ccc")
ax[1].set(xlabel="phase", title=f"Folded at the TRUE period {TRUE_PERIOD} d (we don't know this!)"); plt.tight_layout()
""")
md("""
## 2. The target: $\\log\\phi(f)$
For a trial frequency $f$, the model is a wave plus noise:
$y_i = a\\sin(2\\pi f t_i) + b\\cos(2\\pi f t_i) + c + \\varepsilon_i$.
The wave's size, phase and mean ($a, b, c$) enter **linearly**, so they can be integrated out exactly.
That leaves a function of $f$ alone:

$$\\log\\phi(f) = -\\tfrac12\\chi^2_{\\min}(f) - \\tfrac12\\log\\det(X^\\top W X), \\qquad f \\in [0.02, 1.5]$$

We never compute the normalising constant $C$. Metropolis–Hastings only needs ratios $\\phi(f')/\\phi(f)$.
""")
code("""
F_MIN, F_MAX = 0.02, 1.5        # uniform prior: periods from 0.67 to 50 days

def log_phi(f):
    if not (F_MIN <= f <= F_MAX):
        return -np.inf                                   # zero prior outside the range
    X = np.column_stack([np.sin(2*np.pi*f*t), np.cos(2*np.pi*f*t), np.ones_like(t)])
    w = 1 / sigma**2
    A = X.T @ (X * w[:, None])
    theta = np.linalg.solve(A, X.T @ (w * y))            # best-fitting wave at this f
    chi2 = np.sum(w * (y - X @ theta)**2)
    return -0.5 * chi2 - 0.5 * np.linalg.slogdet(A)[1]
""")
md("""
## 3. The answer key (only possible because this problem is one-dimensional)
Evaluate $\\phi$ on a fine grid and normalise. We use it to **grade** the sampler.
""")
code("""
grid = np.linspace(F_MIN, F_MAX, 20000)
lg = np.array([log_phi(f) for f in grid])
exact = np.exp(lg - lg.max()); exact /= np.trapezoid(exact, grid)

def mass_near(f0, x=None, width=0.02):
    \"\"\"Probability within +-width of f0: exact (x=None) or share of MH samples.\"\"\"
    if x is None:
        return np.trapezoid(np.where(abs(grid - f0) < width, exact, 0), grid)
    return np.mean(abs(np.asarray(x) - f0) < width)

# local maxima, biggest first
is_max = (exact[1:-1] > exact[:-2]) & (exact[1:-1] > exact[2:])
peaks = grid[1:-1][is_max]; peaks = peaks[np.argsort(-exact[1:-1][is_max])][:3]
plt.figure(figsize=(12, 3)); plt.plot(grid, exact, "k", lw=1)
plt.axvline(F_TRUE, color="#eb6834", ls="--", label="true f")
plt.xlabel("frequency f (cycles/day)"); plt.ylabel("posterior density"); plt.legend()
plt.title(f"Exact posterior: {is_max.sum()} local peaks"); plt.show()
for p in peaks: print(f"peak at f = {p:.4f} (P = {1/p:.3f} d): probability {mass_near(p):.1%}")
""")
md("""
## 4. Metropolis–Hastings, written out in full
Each step:
1. **Propose.** Usually a small random step; with probability `p_jump`, a jump to a uniformly random frequency.
   Both moves are symmetric, so no Hastings correction is needed yet.
2. **Accept or reject.** Move with probability $\\min\\big(1, \\phi(f')/\\phi(f)\\big)$.
3. **Record** the current frequency, even after a rejection.
""")
code("""
def metropolis_hastings(f0, n_steps, step, p_jump=0.0, seed=0):
    rng = np.random.default_rng(seed)
    chain = np.empty(n_steps)
    f, lp = f0, log_phi(f0)
    accepted = 0
    for k in range(n_steps):
        if rng.random() < p_jump:
            f_new = rng.uniform(F_MIN, F_MAX)            # long jump
        else:
            f_new = f + step * rng.normal()              # small step
        lp_new = log_phi(f_new)
        if np.log(rng.random()) < lp_new - lp:           # accept with prob min(1, ratio)
            f, lp = f_new, lp_new
            accepted += 1
        chain[k] = f                                     # record (even after a rejection)
    return chain, accepted / n_steps

def split_rhat(chains):
    h = chains.shape[1] // 2
    parts = np.vstack([chains[:, :h], chains[:, h:2*h]]); n = parts.shape[1]
    W = parts.var(axis=1, ddof=1).mean(); B = n * parts.mean(axis=1).var(ddof=1)
    return np.sqrt(((n - 1) / n * W + B / n) / W)
""")
md("""
## 5. Small steps only: the hiker gets stuck
Four chains start at different frequencies. The step size is 2.4 × the width of the main peak (see §7).
""")
code("""
STEP, N, BURN = 0.005, 20000, 4000
STARTS = [0.1, 0.5, 0.9, 1.4]

def run_four(p_jump):
    out = [metropolis_hastings(f0, N, STEP, p_jump, seed=i) for i, f0 in enumerate(STARTS)]
    return np.array([c for c, _ in out]), np.mean([a for _, a in out])

def show(chains, title):
    fig, ax = plt.subplots(1, 2, figsize=(12, 3.4), gridspec_kw={"width_ratios": [2, 1]})
    for c, f0 in zip(chains, STARTS): ax[0].plot(c, ".", ms=1, label=f"start {f0}")
    ax[0].axhline(F_TRUE, color="k", ls="--", lw=0.8); ax[0].set(xlabel="step", ylabel="f", title=title)
    ax[0].legend(markerscale=8, fontsize=8)
    kept = chains[:, BURN:]
    ax[1].hist(kept.ravel(), bins=np.linspace(F_MIN, F_MAX, 600), density=True, color="#2a78d6", alpha=.6)
    ax[1].plot(grid, exact, "k", lw=.8); ax[1].set(xlabel="f", title="samples vs exact"); plt.tight_layout(); plt.show()
    print(f"split R-hat = {split_rhat(kept):.2f}   (about 1.00 means the chains agree)")
    for p in peaks: print(f"  near f={p:.3f}: exact {mass_near(p):.1%}   MH {mass_near(p, kept.ravel()):.1%}")

rw, acc = run_four(0.0); print(f"acceptance rate {acc:.0%}")
show(rw, "Small steps only")
""")
md("""
Every chain is a *correct* MH chain: the posterior is still its stationary distribution.
But each chain sits on whichever peak it reached first, so they disagree (R-hat ≫ 1).
**Stationary ≠ converged.**

## 6. Add 5% long jumps
""")
code("""
mix, acc = run_four(0.05); print(f"acceptance rate {acc:.0%}")
show(mix, "Small steps + 5% long jumps")
""")
md("""
## 7. The step-size choice
If steps are too small, nearly every proposal is accepted, but the chain crawls. If they're too big,
nearly every proposal is rejected. **Effective sample size (ESS)** counts how many independent draws
the chain is worth. The theory for Gaussian targets suggests a step of about 2.4 × the peak width.
""")
code("""
def ess(x):
    x = x - x.mean(); n = len(x); acf = np.correlate(x, x, "full")[n-1:] / (x.var() * np.arange(n, 0, -1))
    s = 0
    for r in acf[1:]:
        if r < 0: break
        s += r
    return n / (1 + 2 * s)

m = abs(grid - peaks[0]) < 0.01                             # s.d. of the main peak, from the answer key
w_ = exact[m] / exact[m].sum(); width = np.sqrt(np.sum(w_ * (grid[m] - np.sum(w_ * grid[m]))**2))
print(f"main peak width (s.d.) = {width:.5f} cycles/day")
print(" step/width  acceptance   ESS per 1000 steps")
for m in [0.1, 0.3, 1, 2.4, 6, 20]:
    c, a = metropolis_hastings(peaks[0], 5000, m * width, seed=1)
    print(f"{m:10.1f}  {a:10.0%}   {1000 * ess(c[500:]) / 4500:10.0f}")
""")
md("""
## 8. Smart jumps: the Hastings correction
Jumping *uniformly* wastes most jumps. Our real sampler jumps to **likely** places instead:
the periodogram's peaks, half and double those frequencies, and the daily aliases $f \\pm 1$.
These moves come from a fixed distribution $g$, which is **not symmetric**. So the acceptance
probability gains a correction:

$$\\alpha = \\min\\Big(1, \\frac{\\phi(f')\\,g(f)}{\\phi(f)\\,g(f')}\\Big)$$

If $g$ proposes a spot too eagerly, moves into it are discounted, so the chain still samples $\\phi$.
""")
code("""
from astropy.timeseries import LombScargle
fg = np.arange(F_MIN, F_MAX, 1e-4)
power = LombScargle(t, y, sigma).power(fg)
top = fg[np.argsort(power)[::-1]]
cands = []
for f in top:                                                # 6 distinct periodogram peaks
    if all(abs(f - c) > 0.01 for c in cands): cands.append(f)
    if len(cands) == 6: break
cands = [c for f in cands for c in (f, f/2, 2*f, abs(f - 1.0027), f + 1.0027) if F_MIN <= c <= F_MAX]
mus, sd = np.array(cands), 0.003

def g_sample(rng):
    if rng.random() < 0.05: return rng.uniform(F_MIN, F_MAX)          # 5% floor: never zero
    return rng.choice(mus) + sd * rng.normal()
def g_logpdf(f):
    mixture = np.mean(np.exp(-0.5 * ((f - mus) / sd)**2) / (sd * np.sqrt(2 * np.pi)))
    return np.log(0.95 * mixture + 0.05 / (F_MAX - F_MIN))

def mh_smart(f0, n_steps, step, p_ind=0.3, seed=0, hastings=True):
    rng = np.random.default_rng(seed); chain = np.empty(n_steps); f, lp = f0, log_phi(f0)
    for k in range(n_steps):
        if rng.random() < p_ind:
            f_new = g_sample(rng); lp_new = log_phi(f_new)
            log_alpha = lp_new - lp
            if hastings:
                log_alpha += g_logpdf(f) - g_logpdf(f_new)              # Hastings correction
        else:
            f_new = f + step * rng.normal(); lp_new = log_phi(f_new)
            log_alpha = lp_new - lp
        if np.log(rng.random()) < log_alpha: f, lp = f_new, lp_new
        chain[k] = f
    return chain

print(f"{len(mus)} candidate frequencies from the periodogram, harmonics and aliases")
smart = np.array([mh_smart(f0, N, STEP, seed=i) for i, f0 in enumerate(STARTS)])
show(smart, "Small steps + 30% smart jumps (Hastings-corrected)")
""")
md("""
**What if I forget the correction?** The chains still agree with each other (R-hat ≈ 1), but they agree on the
**wrong** answer: they over-visit the spots the jump machine favours. Agreement alone isn't enough.
""")
code("""
wrong = np.array([mh_smart(f0, N, STEP, seed=i, hastings=False) for i, f0 in enumerate(STARTS)])
show(wrong, "Smart jumps WITHOUT the Hastings correction (wrong!)")
""")
md("""
## 9. Watch it: one step at a time, then fast-forward
The top panel shows the walker on the posterior. The bottom panel shows the histogram of recorded steps filling in.
""")
code("""
rng = np.random.default_rng(11)
f, lp = 0.30, log_phi(0.30); hist = []
fig, (a1, a2) = plt.subplots(2, 1, figsize=(10, 5.2), gridspec_kw={"height_ratios": [1.4, 1]})
def frame(i):
    global f, lp
    n = 1 if i < 25 else 600                       # first 25 frames: one step each; then fast-forward
    for _ in range(n):
        fp = rng.uniform(F_MIN, F_MAX) if rng.random() < 0.05 else f + STEP * rng.normal()
        lpp = log_phi(fp); ok = np.log(rng.random()) < lpp - lp
        if ok: f, lp = fp, lpp
        hist.append(f)
    a1.clear(); a1.plot(grid, exact, "k", lw=1); a1.set_yticks([])
    if i < 25:
        a1.plot([fp], [np.interp(fp, grid, exact)], "o", mfc="w", mec="gray", ms=9)
        a1.set_title(f"step {len(hist)}: proposal {'ACCEPTED' if ok else 'rejected'}", loc="left",
                     color="#1baf7a" if ok else "#d64545")
    else:
        a1.set_title(f"{len(hist):,} steps", loc="left")
    a1.plot([f], [np.interp(f, grid, exact)], "o", color="#2a78d6", ms=10)
    a2.clear(); a2.hist(hist, bins=np.linspace(F_MIN, F_MAX, 600), density=True, color="#2a78d6", alpha=.6)
    a2.plot(grid, exact, "k", lw=.8); a2.set_xlim(F_MIN, F_MAX); a2.set_ylim(0, exact.max() * 1.2); a2.set_yticks([])
    a2.set_xlabel("frequency f")
anim = animation.FuncAnimation(fig, frame, frames=70, interval=250); plt.close(fig)
HTML(anim.to_jshtml())
""")
md("""
## 10. The same idea on a real star (optional; needs the repository)
This runs our full sampler on ZTF data for AKDH J184333.95−010809.1. It uses 3 harmonics,
per-camera offsets, a fitted noise scale and smart jumps.
""")
code("""
import os, sys, time
REPO = os.path.abspath("..")
path = os.path.join(REPO, "results/vsx_submission/435209100016718/ztf_r_lightcurve.csv")
if os.path.exists(path):
    sys.path.insert(0, REPO)
    import pandas as pd
    from starsearch.model import LightCurve
    from starsearch.sampler import analyse
    from starsearch.ztf import clean
    d = pd.read_csv(path)
    tt, yy, ee, gg = clean(d.mjd_utc.values, d.r_mag.values, d.r_err.values, d.ztf_record.values)
    lc = LightCurve(tt, yy, ee, K=3, f_max=10.0, groups=gg)
    t0 = time.time(); r = analyse(lc, np.random.default_rng(0), n_chains=3, n_steps=3000, burn=600)
    print(f"{len(tt)} points over {lc.T:.0f} days, {time.time()-t0:.1f} s")
    print(f"top period {1/r['f1']:.5f} d, posterior probability {r['p1']:.3f}, R-hat {r['rhat']:.3f}")
    print("Gaia DR4 (released 2 Dec 2026) gives 4.8311 d = 2 x ours: an eclipsing binary with two near-equal eclipses")
else:
    print("Repository data not found; skip.")
""")
md("""
## What to take away
- **MH samples $\\phi(f)$ without its normalising constant.** The fraction of steps spent near $f$ estimates its probability.
- **The shape of the target decides success.** Narrow peaks separated by deep valleys trap small steps.
- **Jumps fix it.** Uniform jumps work; smart jumps work better, but they need the Hastings correction $g(f)/g(f')$.
- **Always check.** Run several chains from different starts, check R-hat, and compare with an answer key when you have one.
""")
nb["cells"] = C
nb.metadata["kernelspec"] = {"name": "python3", "display_name": "Python 3", "language": "python"}
nbf.write(nb, "demo/MH_live_demo.ipynb")
