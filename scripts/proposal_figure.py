"""figs/proposal_g.png: the 'jump machine' g(f) of the smart-jump sampler next to the posterior,
for the 40-night simulated star (data/regime_II.csv)."""
import os, sys
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from starsearch.model import LightCurve
from starsearch.sampler import periodogram_peaks, expand_candidates, refine, Proposal

d = np.loadtxt("data/regime_II.csv", delimiter=",", skiprows=1)
lc = LightCurve(d[:, 0], d[:, 1], d[:, 2], K=1, f_min=0.02, f_max=1.5)
peaks, _ = periodogram_peaks(lc); cands = expand_candidates(lc, peaks); mus, sds, logm = refine(lc, cands)
g = Proposal(mus, sds, logm, lc.f_min, lc.f_max)
grid = np.linspace(lc.f_min, lc.f_max, 8000)
post = np.exp(lc.log_like_many(grid) - lc.log_like_many(grid).max()); post /= np.trapezoid(post, grid)
gp = np.exp([g.logpdf(f) for f in grid])
plt.rcParams.update({"font.size": 13, "axes.spines.top": False, "axes.spines.right": False})
fig, ax = plt.subplots(2, 1, figsize=(12, 5.2), sharex=True)
ax[0].plot(grid, post, color="#1b1b1b", lw=1.2); ax[0].set_yticks([]); ax[0].set_ylabel("posterior π(f)")
ax[0].set_title("Target: where the probability is", loc="left", fontweight="bold")
ax[1].fill_between(grid, gp, color="#2a78d6", alpha=0.35, lw=0); ax[1].plot(grid, gp, color="#2a78d6", lw=1)
for m in mus: ax[1].axvline(m, color="#f2a33a", lw=0.8, alpha=0.7)
ax[1].set_yticks([]); ax[1].set_ylabel("jump machine g(f)"); ax[1].set_xlabel("frequency f (cycles per day)")
ax[1].set_title(f"Jump machine: {len(mus)} candidate spots (orange) from the periodogram, its halves, doubles and daily aliases, + 5% uniform",
                loc="left", fontweight="bold", fontsize=12)
fig.tight_layout(); fig.savefig("figs/proposal_g.png", dpi=170)
print(len(mus), "candidates")
