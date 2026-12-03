"""Animations for the talk, on the same 40-night simulated star as the slides (data/regime_II.csv).

figs/anim_hiker.gif           one MH step at a time (propose, compare heights, accept or reject),
                              then fast-forward: the histogram of recorded frequencies fills in
                              the posterior curve
figs/anim_stuck_vs_jumps.gif  four chains with small steps only (stuck) vs small steps + 5% long
                              jumps (mix), drawn as they run
"""
import os, sys
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.animation import PillowWriter

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from stellar_mh import log_posterior, split_rhat

INK, MUTED, BLUE, GREEN, RED, AMBER, GRID = "#1b1b1b", "#5c5b57", "#2a78d6", "#1baf7a", "#d64545", "#f2a33a", "#e4e3df"
plt.rcParams.update({"font.size": 13, "axes.spines.top": False, "axes.spines.right": False})
d = np.loadtxt("data/regime_II.csv", delimiter=",", skiprows=1)
t, y, s = d[:, 0], d[:, 1], d[:, 2]
F_MIN, F_MAX, F_TRUE, STEP = 0.02, 1.5, 1 / 2.7, 0.00515
lt = lambda f: log_posterior(f, t, y, s, F_MIN, F_MAX)
grid = np.linspace(F_MIN, F_MAX, 6000)
lg = np.array([lt(f) for f in grid]); LMAX = lg.max()
dens = np.exp(lg - LMAX); dens /= np.trapezoid(dens, grid)
dens_at = lambda f: np.exp(lt(f) - LMAX) / np.trapezoid(np.exp(lg - LMAX), grid) if F_MIN <= f <= F_MAX else 0.0

# ------------------------------------------------------------------ 1. hiker
rng = np.random.default_rng(7)
fig = plt.figure(figsize=(10, 6.2))
gs = fig.add_gridspec(2, 2, height_ratios=[1.6, 1], width_ratios=[3.2, 1])
ax = fig.add_subplot(gs[0, :]); bx = fig.add_subplot(gs[1, 0]); cx = fig.add_subplot(gs[1, 1])
PEAKS = [(F_TRUE, "0.37"), (0.63, "0.63"), (1.37, "1.37")]
def mass(x, ws):
    return [np.mean(np.abs(np.asarray(x) - c) < 0.02) for c, _ in PEAKS] if ws is None else \
           [np.trapezoid(np.where(np.abs(grid - c) < 0.02, dens, 0), grid) for c, _ in PEAKS]
EXACT = mass(None, True)
def bars(vals=None):
    cx.clear(); xs = np.arange(3)
    cx.bar(xs - 0.2, EXACT, 0.38, color=INK, label="exact")
    if vals is not None: cx.bar(xs + 0.2, vals, 0.38, color=BLUE, alpha=0.7, label="share of steps")
    cx.set_xticks(xs, [l for _, l in PEAKS], fontsize=10); cx.set_ylim(0, 1.0); cx.set_yticks([0, 0.25, 0.5, 0.75, 1.0])
    cx.set_title("probability near each peak", fontsize=11, loc="left"); cx.legend(fontsize=9, frameon=False, loc="upper right")
w = PillowWriter(fps=4)
w.setup(fig, "figs/anim_hiker.gif", dpi=90)

def top(xlim, title):
    ax.clear(); ax.plot(grid, dens, color=INK, lw=1.4); ax.set_xlim(*xlim)
    ax.set_ylim(0, dens.max() * 1.25); ax.set_yticks([]); ax.set_ylabel("posterior\ndensity π(f)")
    ax.set_title(title, loc="left", fontweight="bold", fontsize=14)

f = 0.3772; recorded = []
ZOOM = (0.355, 0.387)
for k in range(12):
    fp = f + STEP * rng.normal()
    r = dens_at(fp) / dens_at(f); u = rng.random(); acc = u < r
    for phase in (0, 1):
        top(ZOOM, f"Step {k + 1}: propose a nearby frequency, compare heights")
        ax.plot([f], [dens_at(f)], "o", ms=13, color=BLUE, zorder=5)
        ax.annotate("", (fp, dens_at(fp)), (f, dens_at(f)), arrowprops=dict(arrowstyle="->", color=MUTED, lw=1.6, ls="--"))
        ax.plot([fp], [dens_at(fp)], "o", ms=11, mfc="white", mec=MUTED, mew=2, zorder=5)
        if r >= 1:
            msg = f"height ratio π(f′)/π(f) = {r:.2f} ≥ 1  →  uphill: always move"
        else:
            msg = f"height ratio π(f′)/π(f) = {r:.2f}  →  move with probability {r:.2f}"
        ax.text(0.01, 0.95, msg, transform=ax.transAxes, va="top", fontsize=12.5, color=INK)
        if phase == 1:
            if r < 1:
                ax.text(0.01, 0.80, f"random number {u:.2f} {'<' if acc else '≥'} {r:.2f}  →  {'ACCEPT' if acc else 'REJECT, stay put'}",
                        transform=ax.transAxes, va="top", fontsize=12.5, color=GREEN if acc else RED, fontweight="bold")
            else:
                ax.text(0.01, 0.80, "ACCEPT", transform=ax.transAxes, va="top", fontsize=12.5, color=GREEN, fontweight="bold")
        bx.clear(); bx.set_xlim(*ZOOM); bx.set_yticks([]); bx.set_xlabel("frequency f (cycles per day)")
        rec = recorded + ([fp if acc else f] if phase == 1 else [])
        bx.plot(rec, np.arange(len(rec)), "o-", color=BLUE, ms=6, lw=0.8)
        bx.set_ylim(-1, 13); bx.invert_yaxis(); bx.set_ylabel("recorded\nsteps")
        bx.set_title("Write down where you are after every step, even after a rejection", loc="left", fontsize=12)
        bars()
        fig.tight_layout()
        for _ in range(4 if phase == 0 else 5): w.grab_frame()
    if acc: f = fp
    recorded.append(f)

# fast-forward: RW + 5% uniform jumps (the simulated-star sampler)
chain = []; lp = lt(f)
cur = f
for n_target in np.unique(np.geomspace(200, 120000, 45).astype(int)):
    while len(chain) < n_target:
        fp = rng.uniform(F_MIN, F_MAX) if rng.random() < 0.05 else cur + STEP * rng.normal()
        lpp = lt(fp)
        if np.log(rng.random()) < lpp - lp: cur, lp = fp, lpp
        chain.append(cur)
    top((F_MIN, F_MAX), "Fast-forward: thousands of steps (with occasional long jumps)")
    ax.plot([cur], [dens_at(cur)], "o", ms=11, color=BLUE, zorder=5)
    ax.text(0.99, 0.95, f"{len(chain):,} steps", transform=ax.transAxes, ha="right", va="top", fontsize=14, fontweight="bold")
    bx.clear(); bx.hist(chain, bins=np.linspace(F_MIN, F_MAX, 900), density=True, color=BLUE, alpha=0.55, label="histogram of recorded steps")
    bx.plot(grid, dens, color=INK, lw=1.2, label="exact posterior")
    bx.set_xlim(F_MIN, F_MAX); bx.set_ylim(0, dens.max() * 1.3); bx.set_yticks([]); bx.set_xlabel("frequency f (cycles per day)")
    bx.legend(loc="upper center", frameon=False, fontsize=10)
    bx.set_title("Time spent near each frequency  →  its probability", loc="left", fontsize=12)
    bars(mass(chain, None))
    fig.tight_layout(); w.grab_frame()
for _ in range(16): w.grab_frame()
w.finish(); plt.close(fig)

# ------------------------------------------------------------------ 2. stuck vs jumps
rng = np.random.default_rng(3)
starts = [0.1, 0.5, 0.9, 1.4]; cols = [BLUE, "#eb6834", GREEN, AMBER]
N = 60000

def run(pj):
    out = np.empty((4, N))
    for c, f0 in enumerate(starts):
        cur, lp = f0, lt(f0)
        for k in range(N):
            fp = rng.uniform(F_MIN, F_MAX) if (pj and rng.random() < pj) else cur + STEP * rng.normal()
            lpp = lt(fp)
            if np.log(rng.random()) < lpp - lp: cur, lp = fp, lpp
            out[c, k] = cur
    return out
A, B = run(0.0), run(0.05)
fig, axs = plt.subplots(1, 2, figsize=(11, 4.8), sharey=True)
w = PillowWriter(fps=6); w.setup(fig, "figs/anim_stuck_vs_jumps.gif", dpi=85)
for n in np.linspace(600, N, 50).astype(int):
    for a, ch, title in ((axs[0], A, "Small steps only"), (axs[1], B, "Small steps + 5% long jumps")):
        a.clear()
        for c in range(4):
            idx = np.arange(0, n, 60)
            a.plot(idx / 1000, ch[c, idx], ".", ms=2.5, color=cols[c])
        a.axhline(F_TRUE, color=INK, ls="--", lw=1)
        a.set_xlim(0, N / 1000); a.set_ylim(F_MIN, F_MAX)
        rh = split_rhat(ch[:, n // 5:n]) if n > 2000 else np.nan
        a.set_xlabel("step (thousands)")
        a.set_title(f"{title}   R-hat = {rh:.2f}" if np.isfinite(rh) else title, loc="left", fontweight="bold",
                    color=INK if not np.isfinite(rh) else (GREEN if rh < 1.05 else RED))
    axs[0].set_ylabel("frequency f"); axs[0].text(0.5, F_TRUE + 0.02, "true f", fontsize=10)
    fig.tight_layout(); w.grab_frame()
for _ in range(12): w.grab_frame()
w.finish(); plt.close(fig)
print("done", os.path.getsize("figs/anim_hiker.gif") // 1024, "KB", os.path.getsize("figs/anim_stuck_vs_jumps.gif") // 1024, "KB")
