"""Write demo/StarSearch_playground.ipynb: an interactive Metropolis–Hastings playground for Google Colab.

The notebook is self-contained (numpy, matplotlib, ipywidgets: all preinstalled on Colab), so it runs
without the rest of the repository.

    python scripts/make_colab_notebook.py
"""
from pathlib import Path
import nbformat as nbf

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "demo" / "StarSearch_playground.ipynb"
COLAB = "https://colab.research.google.com/github/cognitogramma/starsearch-/blob/main/demo/StarSearch_playground.ipynb"

cells = []
md = lambda s: cells.append(nbf.v4.new_markdown_cell(s.strip()))
code = lambda s: cells.append(nbf.v4.new_code_cell(s.strip()))

md(f"""
# StarSearch playground: Metropolis–Hastings you can tweak

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)]({COLAB})

**How to use it.** Run the first two cells (*Runtime → Run all* works too). Then use the sliders under each heading
and press the orange button to redraw.

1. **The star.** Make a simulated star and see the exact posterior over its frequency.
2. **The chain.** Run Metropolis–Hastings on that star and compare its histogram with the exact answer.
3. **The step size.** See why about 2.4 × the peak width works best.

One sample is one frequency $f$ (cycles per day; the period is $P = 1/f$). The target is
$\\pi(f) \\propto \\varphi(f) = $ prior × likelihood. We never need the normalising constant.
""")

code(r'''
#@title Setup: the model, the exact posterior and the sampler (run this first)
import numpy as np
import matplotlib.pyplot as plt
import ipywidgets as W
from IPython.display import display

plt.rcParams.update({"figure.dpi": 100, "axes.spines.top": False, "axes.spines.right": False, "font.size": 10})
BLUE, ORANGE, INK, GREY = "#2a78d6", "#e8962a", "#0b1020", "#9aa0a6"
SIDEREAL = 1.0027          # a ground telescope sees the sky repeat every sidereal day

def make_star(period=2.7, nights=40, span=90, amplitude=0.45, noise=0.5, visits=1,
              cadence="once a night (ground)", seed=12, f_min=0.02, f_max=1.5):
    """Simulate a sinusoidal variable star and the times a telescope looks at it."""
    rng = np.random.default_rng(seed)
    if cadence.startswith("once"):
        used = np.sort(rng.choice(span, min(nights, span), replace=False))
        t = (used[:, None] + rng.uniform(0, 0.25, (used.size, visits))).ravel()   # within a 6-hour night
    else:
        t = np.sort(rng.uniform(0, span, nights * visits))                          # any time: from space
    sigma = np.full(t.size, noise)
    y = amplitude * np.sin(2 * np.pi * t / period + 0.8) + 10 + rng.normal(0, noise, t.size)
    star = dict(t=t, y=y, sigma=sigma, w=1 / sigma**2, period=period, f_true=1 / period,
                f_min=f_min, f_max=f_max, T=t.max() - t.min())
    exact_posterior(star)
    return star

def log_phi(f, star):
    """log of prior x likelihood with a, b, c integrated out exactly. Vectorised over f."""
    f = np.atleast_1d(np.asarray(f, float))
    out = np.full(f.shape, -np.inf)
    ok = (f >= star["f_min"]) & (f <= star["f_max"])
    if ok.any():
        t, y, w = star["t"], star["y"], star["w"]
        ph = 2 * np.pi * f[ok, None] * t[None, :]
        X = np.stack([np.sin(ph), np.cos(ph), np.ones_like(ph)], -1)             # (m, n, 3)
        A = np.einsum("mni,n,mnj->mij", X, w, X)
        theta = np.linalg.solve(A, np.einsum("mni,n->mi", X, w * y)[..., None])[..., 0]
        chi2 = np.sum(w * (y - np.einsum("mni,mi->mn", X, theta))**2, axis=1)
        out[ok] = -0.5 * chi2 - 0.5 * np.linalg.slogdet(A)[1]
    return out

def exact_posterior(star):
    """The answer key: log_phi on a fine grid, normalised. Also finds the peaks and their probabilities."""
    T = max(star["T"], 1.0)
    n = int(min(max(20000, 25 * (star["f_max"] - star["f_min"]) * T), 120000))
    grid = np.linspace(star["f_min"], star["f_max"], n)
    lg = np.concatenate([log_phi(c, star) for c in np.array_split(grid, max(1, n // 4000))])
    p = np.exp(lg - lg.max()); p /= np.trapezoid(p, grid)
    is_max = np.r_[False, (p[1:-1] > p[:-2]) & (p[1:-1] >= p[2:]), False]
    order = np.argsort(-p[is_max]); peaks = grid[is_max][order]
    half = 0.5 / T                                               # a peak is about 1/T wide
    chosen = []
    for f0 in peaks:                                             # the three biggest distinct peaks
        if all(abs(f0 - c) > 2 * half for c in chosen): chosen.append(f0)
        if len(chosen) == 3: break
    mass = [np.trapezoid(np.where(abs(grid - c) < half, p, 0), grid) for c in chosen]
    m = abs(grid - chosen[0]) < half                             # width (s.d.) of the main peak
    wts = p[m] / p[m].sum(); mu = np.sum(wts * grid[m])
    star.update(grid=grid, lg=lg, exact=p, peaks=np.array(chosen), masses=np.array(mass), half=half,
                width=np.sqrt(np.sum(wts * (grid[m] - mu)**2)), n_peaks=int(is_max.sum()))

def jump_machine(star, spread=1.5):
    """The aimed-jump proposal g: Gaussians at likely spots, plus a 5% uniform floor."""
    coarse = star["grid"][::10]; lc = star["lg"][::10]
    is_max = np.r_[False, (lc[1:-1] > lc[:-2]) & (lc[1:-1] >= lc[2:]), False]
    top = coarse[is_max][np.argsort(-lc[is_max])][:6]            # six best peaks of a quick scan
    spots = [c for f in top for c in (f, f / 2, 2 * f, abs(f - SIDEREAL), f + SIDEREAL)
             if star["f_min"] <= c <= star["f_max"]]
    mus, sd, lo, hi = np.array(spots), spread * star["width"], star["f_min"], star["f_max"]
    def sample(rng, k):
        x = rng.choice(mus, k) + sd * rng.normal(size=k)
        floor = rng.random(k) < 0.05
        x[floor] = rng.uniform(lo, hi, floor.sum())
        return x
    def logpdf(f):
        f = np.atleast_1d(f)
        mix = np.mean(np.exp(-0.5 * ((f[:, None] - mus) / sd)**2), axis=1) / (sd * np.sqrt(2 * np.pi))
        return np.log(0.95 * mix + 0.05 / (hi - lo))
    return sample, logpdf, mus

def metropolis_hastings(star, n_steps=20000, step=None, p_jump=0.05, jumps="uniform",
                        hastings=True, starts=None, seed=0):
    """Several chains side by side. Each step: propose, compare, accept or stay, record."""
    rng = np.random.default_rng(seed)
    lo, hi = star["f_min"], star["f_max"]
    f = np.array(starts if starts is not None else np.linspace(lo, hi, 6)[1:-1], float)
    step = np.broadcast_to(np.asarray(step if step is not None else 2.4 * star["width"], float), f.shape)
    k = f.size
    g_sample, g_logpdf, _ = jump_machine(star) if jumps == "aimed" else (None, None, None)
    lp = log_phi(f, star); chains = np.empty((k, n_steps)); accepted = np.zeros(k)
    for i in range(n_steps):
        prop = f + step * rng.normal(size=k)                     # small symmetric step
        jump = (rng.random(k) < p_jump) if jumps != "none" else np.zeros(k, bool)
        if jump.any():
            prop[jump] = rng.uniform(lo, hi, jump.sum()) if jumps == "uniform" else g_sample(rng, jump.sum())
        lp_new = log_phi(prop, star)
        log_alpha = lp_new - lp                                  # log of pi(f')/pi(f): C cancels
        if jumps == "aimed" and hastings and jump.any():
            log_alpha[jump] += g_logpdf(f[jump]) - g_logpdf(prop[jump])   # Hastings correction
        move = np.log(rng.random(k)) < log_alpha
        f = np.where(move, prop, f); lp = np.where(move, lp_new, lp); accepted += move
        chains[:, i] = f                                         # record, even after a rejection
    return chains, accepted / n_steps

def split_rhat(chains):
    h = chains.shape[1] // 2
    parts = np.vstack([chains[:, :h], chains[:, h:2 * h]]); n = parts.shape[1]
    Wv = parts.var(axis=1, ddof=1).mean(); B = n * parts.mean(axis=1).var(ddof=1)
    return float(np.sqrt(((n - 1) / n * Wv + B / n) / Wv)) if Wv > 0 else np.inf

def ess(x):
    """Effective sample size of one chain (autocorrelation via FFT, summed until it turns negative)."""
    x = np.asarray(x) - np.mean(x); n = x.size
    if x.var() == 0: return 1.0
    F = np.fft.rfft(x, 2 * n); acf = np.fft.irfft(F * np.conj(F))[:n] / (x.var() * np.arange(n, 0, -1))
    s = 0.0
    for r in acf[1:]:
        if r < 0: break
        s += r
    return n / (1 + 2 * s)

def panel(controls, render, label, columns=3):
    """Sliders + a button + an output area. Pressing the button calls render(**slider values)."""
    out = W.Output()
    button = W.Button(description=label, button_style="warning", icon="play", layout=W.Layout(width="220px"))
    def go(_=None):
        button.disabled = True
        with out:
            out.clear_output(wait=True)
            try:
                render(**{k: c.value for k, c in controls.items()})
                plt.show()
            finally:
                button.disabled = False
    button.on_click(go)
    grid = W.GridBox(list(controls.values()), layout=W.Layout(grid_template_columns=f"repeat({columns}, 1fr)", grid_gap="4px 18px"))
    display(W.VBox([grid, button, out]))
    go()

S = dict(style={"description_width": "150px"}, layout=W.Layout(width="auto"), continuous_update=False)
print("Ready.")
''')

md("""
## 1. The star

Each slider changes how the star is observed. Watch the posterior on the right side of the bottom panel:

- **Fewer nights or more noise** make the peaks wider and let aliases compete.
- **Once a night** puts extra peaks at $1 - f$ and $1 + f$ (the daily alias). Switch to **any time (space)** and they go away.
- **A longer span** makes every peak narrower: the width is about $1/T$.
- **Seed** draws a different random star. Try seed 2: an alias wins.
- **Prior range** sets the frequencies we allow ($f_{min}$ to $f_{max}$).

The presets reproduce the stars in the talk.
""")

code(r'''
#@title Playground 1: make a star and see its exact posterior
PRESETS = {
    "Regime II: weak, 40 nights (talk)": dict(period=2.7, nights=40, span=90, amplitude=0.45, noise=0.5, visits=1, cadence="once a night (ground)", seed=12),
    "Regime I: strong, 120 points (talk)": dict(period=2.7, nights=60, span=90, amplitude=1.0, noise=0.3, visits=2, cadence="once a night (ground)", seed=1),
    "An alias wins (seed 2)": dict(period=2.7, nights=40, span=90, amplitude=0.45, noise=0.5, visits=1, cadence="once a night (ground)", seed=2),
    "Same star, from space": dict(period=2.7, nights=40, span=90, amplitude=0.45, noise=0.5, visits=1, cadence="any time (space)", seed=12),
}
c1 = dict(
    period=W.FloatSlider(2.7, min=0.7, max=20, step=0.05, description="True period (days)", **S),
    nights=W.IntSlider(40, min=8, max=200, description="Nights observed", **S),
    span=W.IntSlider(90, min=20, max=730, step=10, description="Time span (days)", **S),
    amplitude=W.FloatSlider(0.45, min=0.05, max=2, step=0.05, description="Amplitude", **S),
    noise=W.FloatSlider(0.5, min=0.05, max=1.5, step=0.05, description="Noise", **S),
    visits=W.IntSlider(1, min=1, max=4, description="Visits per night", **S),
    cadence=W.Dropdown(options=["once a night (ground)", "any time (space)"], description="Cadence", **{k: v for k, v in S.items() if k != "continuous_update"}),
    seed=W.IntSlider(12, min=0, max=50, description="Random seed", **S),
    f_range=W.FloatRangeSlider(value=(0.02, 1.5), min=0.01, max=3.0, step=0.01, description="Prior range f (c/d)", **S),
)
preset = W.Dropdown(options=["(custom)"] + list(PRESETS), description="Preset", style=S["style"], layout=W.Layout(width="420px"))
def apply_preset(change):
    for k, v in PRESETS.get(change["new"], {}).items(): c1[k].value = v
preset.observe(apply_preset, names="value"); display(preset)

def render_star(period, nights, span, amplitude, noise, visits, cadence, seed, f_range):
    global STAR
    STAR = make_star(period, nights, span, amplitude, noise, visits, cadence, seed, *f_range)
    s = STAR; t, y, sig = s["t"], s["y"], s["sigma"]
    fig = plt.figure(figsize=(13, 7.2)); gs = fig.add_gridspec(2, 2, height_ratios=[1, 1.15])
    a = fig.add_subplot(gs[0, 0]); a.errorbar(t, y, sig, fmt="o", ms=3, color=BLUE, ecolor="#ddd")
    a.set(xlabel="time (days)", ylabel="brightness", title=f"What the telescope sees: {t.size} snapshots over {s['T']:.0f} days")
    a = fig.add_subplot(gs[0, 1]); best = s["peaks"][0]
    for f0, col, lab in [(s["f_true"], ORANGE, f"true P = {1/s['f_true']:.3f} d"), (best, BLUE, f"best P = {1/best:.3f} d")]:
        ph = (t * f0) % 1; a.plot(np.r_[ph, ph + 1], np.r_[y, y], "o", ms=3, color=col, alpha=.7, label=lab)
    a.set(xlabel="phase", title="Folded at the true period and at the top peak"); a.legend(fontsize=9, loc="upper right")
    a = fig.add_subplot(gs[1, :]); a.plot(s["grid"], s["exact"], color=INK, lw=1)
    if s["f_min"] <= s["f_true"] <= s["f_max"]: a.axvline(s["f_true"], color=ORANGE, ls="--", lw=1, label="true f")
    for f0, m in zip(s["peaks"], s["masses"]):
        a.annotate(f"f = {f0:.3f}\nP = {1/f0:.2f} d\n{m:.0%}", (f0, np.interp(f0, s["grid"], s["exact"])), xytext=(6, -6),
                   textcoords="offset points", fontsize=9, va="top")
    a.set(xlabel="frequency f (cycles per day)", ylabel="posterior density",
          title=f"Exact posterior: {s['n_peaks']:,} local peaks; main peak width (s.d.) {s['width']:.5f} c/d"); a.legend(loc="upper right")
    plt.tight_layout()

panel(c1, render_star, "Make the star")
''')

md("""
## 2. The chain

Four chains start spread across the prior range, so a trapped chain shows up as disagreement.
The first 20% of each chain is thrown away as warm-up.

- **Step size** is in units of the main peak's width. 2.4 is the textbook choice.
- **Jumps:** *none* (small steps only), *uniform* (anywhere in the range), or *aimed* (the jump machine $g$:
  Gaussians at the top peaks of a quick scan, their halves, doubles and daily aliases, plus a 5% uniform floor).
- **Hastings correction** only matters for aimed jumps. Turn it off and watch the chains agree on the wrong proportions:
  $\\alpha = \\min\\{1,\\ \\pi(f')\\,g(f) \\,/\\, \\pi(f)\\,g(f')\\}$.

The chain runs on the star from Playground 1. Change the star there first, then press *Run the chains*.
""")

code(r'''
#@title Playground 2: run Metropolis–Hastings and compare with the exact answer
c2 = dict(
    n_steps=W.IntSlider(20000, min=1000, max=60000, step=1000, description="Steps per chain", **S),
    step_mult=W.FloatLogSlider(2.4, base=10, min=-1, max=2, step=0.05, description="Step (× peak width)", **S),
    jumps=W.ToggleButtons(options=["none", "uniform", "aimed"], value="uniform", description="Jumps", style=S["style"]),
    p_jump=W.FloatSlider(0.05, min=0.0, max=0.6, step=0.01, description="Jump probability", **S),
    hastings=W.Checkbox(True, description="Hastings correction (aimed jumps)", indent=False),
    seed=W.IntSlider(0, min=0, max=50, description="Chain seed", **S),
)

def render_chain(n_steps, step_mult, jumps, p_jump, hastings, seed):
    s = STAR; burn = n_steps // 5
    chains, acc = metropolis_hastings(s, n_steps, step_mult * s["width"], p_jump, jumps, hastings, seed=seed)
    kept = chains[:, burn:]; pooled = kept.ravel()
    rhat = split_rhat(kept); n_eff = sum(ess(c) for c in kept)
    fig = plt.figure(figsize=(13, 7.4)); gs = fig.add_gridspec(2, 3, height_ratios=[1, 1])
    a = fig.add_subplot(gs[0, :2])
    for c in chains: a.plot(c, ".", ms=0.8)
    a.axhline(s["f_true"], color="k", ls="--", lw=0.8); a.axvspan(0, burn, color="#eee", zorder=-1)
    a.set(xlabel="step", ylabel="frequency f", ylim=(s["f_min"], s["f_max"]),
          title=f"Four chains   ·   R-hat {rhat:.3f}   ·   accepted {acc.mean():.0%}   ·   effective samples ≈ {n_eff:,.0f}")
    a = fig.add_subplot(gs[0, 2]); a.axis("off")
    verdict = ("the chains agree" if rhat < 1.05 else "the chains DISAGREE: at least one is trapped")
    a.text(0, 0.95, f"Step size  {step_mult:.2g} × {s['width']:.2g} c/d\nJumps      {jumps}" + (f", {p_jump:.0%}" if jumps != "none" else "")
           + (f"\nHastings   {'on' if hastings else 'OFF'}" if jumps == "aimed" else "") + f"\n\nR-hat {rhat:.3f}: {verdict}",
           va="top", family="monospace", fontsize=10)
    a = fig.add_subplot(gs[1, :2])
    a.hist(pooled, bins=np.linspace(s["f_min"], s["f_max"], int(min(4000, max(300, (s["f_max"] - s["f_min"]) / s["width"])))), density=True, color=BLUE, alpha=.55, label="MH samples")
    a.plot(s["grid"], s["exact"], color=INK, lw=0.9, label="exact")
    if jumps == "aimed":
        _, g_logpdf, _ = jump_machine(s); g = np.exp(g_logpdf(s["grid"]))
        a.plot(s["grid"], g / g.max() * s["exact"].max() * 0.35, color=ORANGE, lw=0.8, label="jump machine g (scaled)")
    a.set(xlabel="frequency f (cycles per day)", ylabel="density", title="Histogram of recorded steps vs the exact posterior"); a.legend(loc="upper right")
    a = fig.add_subplot(gs[1, 2]); x = np.arange(len(s["peaks"]))
    mh = [np.mean(abs(pooled - f0) < s["half"]) for f0 in s["peaks"]]
    a.bar(x - 0.2, s["masses"] * 100, 0.4, color=INK, label="exact"); a.bar(x + 0.2, np.array(mh) * 100, 0.4, color=ORANGE, label="MH")
    for i in x: a.text(i - 0.2, s["masses"][i] * 100 + 1, f"{s['masses'][i]:.0%}", ha="center", fontsize=9); a.text(i + 0.2, mh[i] * 100 + 1, f"{mh[i]:.0%}", ha="center", fontsize=9)
    a.set_xticks(x, [f"P = {1/f0:.2f} d" for f0 in s["peaks"]]); a.set(ylabel="% of probability", title="Probability in each peak"); a.legend()
    plt.tight_layout()

panel(c2, render_chain, "Run the chains")
''')

md("""
## 3. The step size

One chain per step size, each started on the main peak. Tiny steps are almost always accepted but barely move;
huge steps are almost always rejected. Effective samples per 1,000 steps peak near 2.4 × the peak width.
""")

code(r'''
#@title Playground 3: sweep the step size
c3 = dict(n_steps=W.IntSlider(8000, min=2000, max=40000, step=1000, description="Steps per chain", **S))
MULTS = np.array([0.1, 0.3, 1, 2.4, 6, 20, 60])

def render_sweep(n_steps):
    s = STAR; f0 = s["peaks"][0]
    chains, acc = metropolis_hastings(s, n_steps, MULTS * s["width"], 0.0, "none", starts=np.full(MULTS.size, f0), seed=1)
    kept = chains[:, n_steps // 10:]; per1000 = [1000 * ess(c) / c.size for c in kept]
    fig, ax = plt.subplots(1, 3, figsize=(13, 3.6)); labels = [f"{m:g}" for m in MULTS]
    ax[0].plot(labels, acc * 100, "o-", color=BLUE); ax[0].set(xlabel="step (× peak width)", ylabel="%", title="Accepted", ylim=(0, 100))
    ax[1].plot(labels, per1000, "o-", color=ORANGE); ax[1].set(xlabel="step (× peak width)", title="Effective samples per 1,000 steps")
    for m, c, col in [(0.1, kept[0], GREY), (2.4, kept[3], ORANGE), (60, kept[-1], INK)]:
        ax[2].plot(c[:600], lw=0.8, color=col, label=f"{m:g} × width")
    ax[2].set(xlabel="step", ylabel="f", title="First 600 kept steps"); ax[2].legend(fontsize=8); plt.tight_layout()

panel(c3, render_sweep, "Sweep the step size", columns=1)
''')

md("""
## Things to try

| Change | What to look for |
|---|---|
| Preset *Regime I*, jumps **none** | The strong star is the hard one: one needle-thin peak, and chains that start far away never find it. R-hat ≫ 1. |
| Same, jumps **uniform** | Every chain lands in the peak within a few thousand steps. |
| Preset *Regime II*, jumps **none** | Each chain gets stuck in whichever alias it reaches first. |
| Jumps **aimed**, jump probability 0.3, Hastings **off** | R-hat ≈ 1, yet the bars disagree with the exact answer. Agreement is not correctness. |
| Cadence **any time (space)** | The alias peaks at 1 − f and 1 + f disappear. |
| Time span 90 → 600 days | Peaks get much narrower; uniform jumps rarely land in one. That is why the real survey uses aimed jumps. |
| Step size 0.1 or 60 | Acceptance near 100% or near 0%, and the histogram fills in slowly either way. |

*StarSearch, Stochastic Processes final project. Code and analysis developed with AI assistance (Claude, ChatGPT).*
""")

nb = nbf.v4.new_notebook(cells=cells)
nb.metadata.update({"colab": {"provenance": [], "toc_visible": True},
                    "kernelspec": {"name": "python3", "display_name": "Python 3"},
                    "language_info": {"name": "python"}})
nbf.write(nb, OUT)
print("wrote", OUT)
