"""Basins of attraction and convergence rates for the Regime II simulated star.

Writes figs/basins.png and results/basins.json. Uses the exact 1D posterior on a grid,
writes the MH kernel out as a matrix, checks that pi is its fixed point (pi K = pi), and
compares the second eigenvalue lambda_2 (convergence rate) of the plain random walk with
the random walk plus 5% uniform jumps."""
import json, os, sys
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from stellar_mh import log_posterior
from starsearch.basins import mh_kernel, spectrum, relaxation_time, basins

d = np.loadtxt("data/regime_II.csv", delimiter=",", skiprows=1)
t, y, s = d[:, 0], d[:, 1], d[:, 2]
F_MIN, F_MAX, F_TRUE = 0.02, 1.5, 1 / 2.7
grid = np.linspace(F_MIN, F_MAX, 2960)                      # spacing 0.0005 cycles/day
logp = np.array([log_posterior(f, t, y, s, F_MIN, F_MAX) for f in grid])
pi = np.exp(logp - logp.max()); pi /= pi.sum()

STEP = 0.00515                                              # same random-walk step as experiments.py
out = {}
for name, pj in (("random_walk", 0.0), ("with_jumps", 0.05)):
    K = mh_kernel(logp, grid, step=STEP, p_jump=pj)
    lam, resid = spectrum(K, pi)
    out[name] = {"lambda_2": float(lam[1]), "relaxation_steps": relaxation_time(lam), "fixed_point_residual": resid}

end, peaks = basins(logp)
mass = {int(p): float(pi[end == p].sum()) for p in peaks}
size = {int(p): float(np.mean(end == p)) for p in peaks}
top = sorted(peaks, key=lambda p: -mass[int(p)])[:3]
out["peaks"] = [{"frequency": float(grid[p]), "period_days": float(1 / grid[p]),
                 "posterior_mass": mass[int(p)], "basin_fraction": size[int(p)]} for p in top]
out["n_local_maxima"] = int(len(peaks))
json.dump(out, open("results/basins.json", "w"), indent=2)
print(json.dumps(out, indent=2))

# figure: posterior with each top peak's basin shaded, plus the convergence comparison
INK, MUTED = "#1b1b1b", "#5c5b57"; cols = ["#2a78d6", "#eb6834", "#1baf7a"]
fig, ax = plt.subplots(1, 2, figsize=(14, 4.4), gridspec_kw={"width_ratios": [2.2, 1]})
ax[0].plot(grid, pi / (grid[1] - grid[0]), color=INK, lw=1.2)
for c, p in zip(cols, top):
    m = end == p
    ax[0].fill_between(grid, 0, np.where(m, ax[0].get_ylim()[1] if False else 1, 0) * 90, color=c, alpha=0.12, step="mid", lw=0)
    ax[0].annotate(f"P = {1 / grid[p]:.2f} d\nmass {mass[int(p)]:.0%}, basin {size[int(p)]:.0%}",
                   (grid[p], pi[p] / (grid[1] - grid[0])), xytext=(8, -6), textcoords="offset points", fontsize=10, color=c)
ax[0].set_ylim(0, 90); ax[0].set_xlabel("frequency (cycles/day)"); ax[0].set_ylabel("posterior density")
ax[0].set_title("Basins of attraction: where an uphill-climbing chain ends up", loc="left", fontweight="bold")
n = np.arange(0, 20001)
for name, c, lab in (("random_walk", "#c3c2b7", "random walk"), ("with_jumps", "#2a78d6", "random walk + 5% jumps")):
    ax[1].semilogy(n, out[name]["lambda_2"] ** n, color=c, lw=2, label=f"{lab}: λ₂ = {out[name]['lambda_2']:.6f}")
ax[1].set_xlabel("MH steps n"); ax[1].set_ylabel("λ₂ⁿ (distance to π, up to a constant)")
ax[1].set_title("How fast the chain forgets its start", loc="left", fontweight="bold"); ax[1].legend(fontsize=9, loc="lower left")
for a in ax: a.spines[["top", "right"]].set_visible(False)
fig.tight_layout(); fig.savefig("figs/basins.png", dpi=170)
