"""Figures for the short talk (slides/build_talk.js).

figs/landscape.png  the period posterior of a real star (AKDH J184333.95-010809.1), with the
                    MH chain's samples, plus how many likelihood evaluations a grid would need
figs/gallery.png    six of the 38 candidates, folded at their MH period
"""
import json, os, sys, time
import numpy as np, pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from starsearch.model import LightCurve
from starsearch.sampler import analyse
from starsearch.ztf import clean

INK, MUTED, BLUE, ORANGE = "#1b1b1b", "#5c5b57", "#2a78d6", "#eb6834"
plt.rcParams.update({"font.size": 12, "axes.spines.top": False, "axes.spines.right": False})

# ---------- 1. landscape of a real star ----------
d = pd.read_csv("results/vsx_submission/435209100016718/ztf_r_lightcurve.csv")
t, y, e, g = clean(d.mjd_utc.values, d.r_mag.values, d.r_err.values, d.ztf_record.values)
lc = LightCurve(t, y, e, K=3, f_max=10.0, groups=g)
rng = np.random.default_rng(1)
t0 = time.time()
r = analyse(lc, rng, n_chains=3, n_steps=3000, burn=600)
t_mh = time.time() - t0
# rerun the chains to keep the samples (analyse returns summaries only)
from starsearch.sampler import periodogram_peaks, expand_candidates, refine, Proposal, mh_chain
peaks, _ = periodogram_peaks(lc); cands = expand_candidates(lc, peaks); mus, sds, logm = refine(lc, cands)
prop = Proposal(mus, sds, logm, lc.f_min, lc.f_max)
samples = np.concatenate([mh_chain(lc, s0, 3000, 2.4 * np.median(sds), prop, rng)[0][600:]
                          for s0 in (mus[np.argmax(logm)], rng.uniform(lc.f_min, lc.f_max), rng.uniform(lc.f_min, lc.f_max))])
n_mh = 3 * 3000 + len(cands) * 31

df = 1 / (10 * lc.T)                       # 10 points per peak width
grid = np.arange(lc.f_min, lc.f_max, df)
t0 = time.time(); lp = lc.log_like_many(grid); t_grid = time.time() - t0
lp -= lp.max()

fig, ax = plt.subplots(1, 2, figsize=(14, 4.6), gridspec_kw={"width_ratios": [1.6, 1]})
ax[0].plot(grid, np.maximum(lp, -400), color=INK, lw=0.4)
ax[0].set_xlabel("frequency (cycles per day)"); ax[0].set_ylabel("log posterior (relative)")
ax[0].set_title(f"Every possible period, scored: {int(np.sum((lp[1:-1] > lp[:-2]) & (lp[1:-1] > lp[2:]))):,} local peaks", loc="left", fontweight="bold")
ax[0].set_ylim(-400, 15)
fb = r["f1"]
ax[0].annotate(f"winning peak\nP = {1/fb:.4f} d", (fb, 0), xytext=(fb + 1.2, -60), color=BLUE, fontsize=11,
               arrowprops=dict(arrowstyle="->", color=BLUE))
sdf = r["sd1"]
fine = np.linspace(fb - 6 * sdf, fb + 6 * sdf, 400)
lpf = lc.log_like_many(fine); pz = np.exp(lpf - lpf.max()); pz /= pz.sum() * (fine[1] - fine[0])
ax[1].hist((samples[np.abs(samples - fb) < 6 * sdf] - fb) * 1e6, bins=40, density=True,
           color=BLUE, alpha=0.45, label="MH chain samples")
ax[1].plot((fine - fb) * 1e6, pz / 1e6, color=INK, lw=1.4, label="exact posterior")
ax[1].set_xlabel("frequency − best (millionths of a cycle per day)"); ax[1].set_yticks([])
ax[1].set_title("Zoom on the winning spike", loc="left", fontweight="bold"); ax[1].legend(frameon=False, fontsize=10)
# rescale histogram to density in units of the x axis
for p in ax[1].patches: p.set_height(p.get_height())
fig.tight_layout(); fig.savefig("figs/landscape.png", dpi=170); plt.close(fig)

info = dict(star="AKDH J184333.95-010809.1", ztf_oid=435209100016718, N=int(len(t)), T_days=float(lc.T),
            grid_points=int(len(grid)), grid_seconds=round(t_grid, 1),
            mh_evaluations=int(n_mh), mh_seconds=round(t_mh, 1),
            P1=float(1 / r["f1"]), p1=float(r["p1"]), P1_sd=float(r["sd1"] / r["f1"] ** 2), rhat=float(r["rhat"]),
            peak_width_cpd=float(1 / lc.T),
            n_local_maxima=int(np.sum((lp[1:-1] > lp[:-2]) & (lp[1:-1] > lp[2:]))))
json.dump(info, open("results/talk_landscape.json", "w"), indent=2)
print(json.dumps(info, indent=2))

# ---------- 2. gallery of six candidates ----------
cat = pd.read_csv("catalogue/AKDH_candidates_v1.csv")
def find_lc(oid):
    for dd in ("results/bulk/candidates", "results/bulk_north/candidates"):
        p = f"{dd}/{oid}.npz"
        if os.path.exists(p):
            z = np.load(p); return z["t"], z["y"], z["e"]
    return None
pick = []
for cls, n in (("EA", 2), ("E", 2), ("EW|PUL", 2)):
    sub = cat[(cat["class"] == cls) & (cat.ztf_oid != 435209100016718)].sort_values("log_bayes_factor", ascending=False)
    pick += [row for _, row in sub.iterrows() if find_lc(row.ztf_oid) is not None][:n]
fig, axs = plt.subplots(2, 3, figsize=(14, 6.6))
names = {"EA": "eclipsing (detached)", "E": "eclipsing", "EW|PUL": "contact binary or pulsator"}
for a, row in zip(axs.ravel(), pick):
    tt, yy, ee = find_lc(row.ztf_oid)
    ph = (tt / row.period_d) % 1
    a.scatter(np.r_[ph, ph + 1], np.r_[yy, yy], s=4, color=BLUE, alpha=0.55, lw=0)
    a.invert_yaxis()
    a.set_title(f"{row.designation}\nP = {row.period_d:.5f} d · {names[row['class']]}", loc="left", fontsize=10.5)
    a.set_xlabel("phase", fontsize=10); a.set_ylabel("r mag", fontsize=10); a.tick_params(labelsize=9)
fig.tight_layout(); fig.savefig("figs/gallery.png", dpi=170); plt.close(fig)
print("gallery:", [r.designation for r in pick])
