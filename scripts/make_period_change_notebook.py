"""Write demo/period_change_explorer.ipynb: a hands-on notebook where you write the code to
test whether an eclipsing binary's period is changing (the first step towards finding a
binary that is about to merge). Exercises have hidden solutions."""
from pathlib import Path
import nbformat as nbf

OUT = Path(__file__).resolve().parents[1] / "demo" / "period_change_explorer.ipynb"
C = []
md = lambda s: C.append(nbf.v4.new_markdown_cell(s.strip()))
code = lambda s: C.append(nbf.v4.new_code_cell(s.strip()))


def solution(s):
    md("<details><summary><b>Show solution</b></summary>\n\n```python\n" + s.strip() + "\n```\n</details>")


md("""# Is this star's period changing?
[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/cognitogramma/StarSearch-/blob/main/demo/period_change_explorer.ipynb)

**The idea.** Two stars touching each other (a *contact binary*) can slowly spiral together and
eventually merge into one star, with a bright flash called a red nova. Only one merger has
been watched from before it happened (V1309 Sco, 2008), and nobody spotted it in advance.
The warning sign is a **period that shrinks over time**.

ZTF has watched our stars for about six years. If the period is shrinking, the eclipses
arrive a little **earlier** each year than a constant period predicts. That drift is called
**O − C** (Observed minus Calculated). A constant period gives a flat O − C. A changing
period gives a **parabola**.

**How to use this notebook.** Cells marked ✏️ are yours to write. Each has a hidden solution
underneath. Try first, then peek. Run cells top to bottom.""")

md("## 0. Setup")
code("""import numpy as np
import matplotlib.pyplot as plt
import io, urllib.request

RAW = "https://raw.githubusercontent.com/cognitogramma/StarSearch-/main/"

def load_star(oid):
    \"\"\"Light curve of one of our candidates: t (days), y (magnitude), e (error).\"\"\"
    try:                                   # running inside the repo
        d = np.load(f"../results/bulk_wide/candidates/{oid}.npz")
    except FileNotFoundError:              # running on Colab: fetch from GitHub
        b = urllib.request.urlopen(RAW + f"results/bulk_wide/candidates/{oid}.npz").read()
        d = np.load(io.BytesIO(b))
    return d["t"], d["y"], d["e"]""")

md("""## 1. Look at the raw data
Our example is **ZTF 436210200062290**, one of the 53 new candidates. Our MH run gave
P ≈ 0.2283 days (5.5 hours), which is typical for a contact binary.

Remember: in magnitudes, **bigger number = fainter**, so we flip the y-axis.""")
code("""OID, P = 436210200062290, 0.22830
t, y, e = load_star(OID)
print(len(t), "observations over", round(t.max() - t.min()), "days")
plt.figure(figsize=(10, 3))
plt.plot(t, y, ".", ms=3); plt.gca().invert_yaxis()
plt.xlabel("time (MJD)"); plt.ylabel("r mag"); plt.show()""")

md("""## 2. ✏️ Exercise 1: fold the light curve
Plotted against time it looks like noise. Fold it: replace each time by its **phase**,
meaning where it falls within one cycle, a number from 0 to 1.

Hint: `np.mod(a, b)` gives the remainder of a / b.""")
code("""def fold(t, P):
    # YOUR CODE: return the phase (0..1) of every time in t
    ...

ph = fold(t, P)
plt.plot(ph, y, ".", ms=3); plt.plot(ph + 1, y, ".", ms=3, c="C0")
plt.gca().invert_yaxis(); plt.xlabel("phase"); plt.show()""")
solution("""def fold(t, P):
    return np.mod(t, P) / P""")

md("""## 3. A smooth model of the shape (given)
To time the eclipses we need a smooth curve that follows the folded shape.
We use a sum of sines and cosines (a Fourier series), fitted by least squares.
This is the same kind of model the MH sampler uses, with more harmonics.""")
code("""def design(t, P, K=6):
    w = 2 * np.pi * t / P
    cols = [np.ones_like(t)]
    for k in range(1, K + 1):
        cols += [np.sin(k * w), np.cos(k * w)]
    return np.column_stack(cols)

def fit_shape(t, y, P, K=6):
    coef = np.linalg.lstsq(design(t, P, K), y, rcond=None)[0]
    return lambda tt: design(tt, P, K) @ coef      # a function you can evaluate anywhere

model = fit_shape(t, y, P)
grid = np.linspace(0, 2 * P, 500)
plt.plot(fold(t, P), y, ".", ms=3, alpha=.4)
plt.plot(grid / P, model(grid), "r"); plt.gca().invert_yaxis(); plt.xlim(0, 1); plt.show()""")

md("""## 3b. Sharpen the period (given)
Our MH period is good to about 5 digits. That sounds precise, but this star has gone round
about 12,000 times in six years. An error of 0.00002 days per cycle adds up to 0.24 days,
more than a whole cycle, and the eclipse timing would be lost.

So we search a very narrow range around the MH value and keep the period with the smallest
misfit. (MH could do this too: it is the same target, just zoomed in a lot.)""")
code("""def refine(t, y, P, width=2e-4, n=4001):
    Ps = np.linspace(P * (1 - width), P * (1 + width), n)
    misfit = [np.sum((y - fit_shape(t, y, p)(t))**2) for p in Ps]
    return Ps[np.argmin(misfit)]

P = refine(t, y, P)
model = fit_shape(t, y, P)
print("refined period:", P)""")

md("""## 4. ✏️ Exercise 2: split the data into observing seasons
The star can only be seen for part of each year, so the data come in clumps.
Split them wherever there is a gap longer than 60 days, and drop seasons with fewer than
30 points (too few to time an eclipse).

Return a list of index arrays, one per season.
Hint: `np.diff(t)` gives the gaps between consecutive times (t is sorted).""")
code("""def seasons(t, gap=60, minpts=30):
    # YOUR CODE
    ...

S = seasons(t)
for s in S:
    print(f"season starting {t[s].min():.0f}: {len(s)} points")""")
solution("""def seasons(t, gap=60, minpts=30):
    breaks = np.where(np.diff(t) > gap)[0] + 1
    return [s for s in np.split(np.arange(len(t)), breaks) if len(s) >= minpts]""")

md("""## 5. ✏️ Exercise 3: measure O − C for each season
Keep the **shape** fixed and slide it in time by a small amount `dt` until it best
matches one season's data. That best `dt` is the season's O − C.

- Try `dt` values from −0.1 P to +0.1 P.
- For each, compute the misfit `sum((y - model(t - dt))**2)` using only that season.
- Also let the season's average brightness differ: subtract the mean of the residual first.
- Return the `dt` with the smallest misfit.""")
code("""def o_minus_c(t, y, model, P):
    # YOUR CODE: return the best time shift dt (in days)
    ...

T  = np.array([t[s].mean() for s in S])
OC = np.array([o_minus_c(t[s], y[s], model, P) for s in S])
plt.plot(T, OC * 24 * 60, "o")
plt.xlabel("time (MJD)"); plt.ylabel("O − C (minutes)"); plt.axhline(0, c="gray"); plt.show()""")
solution("""def o_minus_c(t, y, model, P):
    shifts = np.linspace(-0.1 * P, 0.1 * P, 2001)
    misfit = []
    for dt in shifts:
        r = y - model(t - dt)
        misfit.append(np.sum((r - r.mean())**2))
    return shifts[np.argmin(misfit)]""")

md("""## 6. ✏️ Exercise 4: straight line or parabola?
- A **straight line** in O − C means our period was slightly off but constant. Boring, just a correction.
- A **parabola** means the period is changing. Interesting!

Fit both with `np.polyfit`. For a parabola O − C = c₂τ² + c₁τ + c₀ (τ = time since the middle),
the period changes at rate **dP/dt = 2 c₂ P**.

Convert it to seconds per year to compare with V1309 Sco, which was losing several
seconds per year in its last years before merging. Ordinary contact binaries change by
around 0.01 s/yr or less.""")
code("""tau = T - T.mean()
# YOUR CODE: fit a line and a parabola to OC vs tau, then compute dP/dt
c_line = ...
c_par  = ...
dPdt = ...           # days per day
print("dP/dt =", dPdt * 86400 * 365.25, "seconds per year")""")
solution("""tau = T - T.mean()
c_line = np.polyfit(tau, OC, 1)
c_par  = np.polyfit(tau, OC, 2)
dPdt = 2 * c_par[0] * P
print("dP/dt =", dPdt * 86400 * 365.25, "seconds per year")
tt = np.linspace(tau.min(), tau.max(), 200)
plt.plot(tau, OC * 1440, "o")
plt.plot(tt, np.polyval(c_line, tt) * 1440, label="line")
plt.plot(tt, np.polyval(c_par,  tt) * 1440, label="parabola")
plt.ylabel("O − C (minutes)"); plt.xlabel("days from middle"); plt.legend(); plt.show()""")

md("""## 7. ✏️ Exercise 5: is that number real? Test on a fake star
Any fit gives *some* curvature, even from noise. Before believing a result, test the method
on a star where **you** chose the answer.

Make a fake star with the same times and noise as the real one, but a period that changes at
a rate you pick, then run your steps 3 to 6 on it. Does it get your number back?
Try `true_rate = 0` too: how big is the curvature from noise alone? Run it with a few
different random seeds. That spread is your error bar.

Warning: very fast rates (above ~0.3 s/yr for this star) make the eclipses drift by more
than the ±0.1 P search window, and the method breaks. Can you see why?

Hint: with a changing period the phase is `t/P0 - 0.5 * rate * (t - t0)**2 / P0**2`.""")
code("""true_rate_s_per_yr = 0.03         # try 0, 0.01, 0.03, 0.1 ...
rate = true_rate_s_per_yr / 86400 / 365.25
t0 = t.mean()
# YOUR CODE: build y_fake from the real model shape, then recover dP/dt
...""")
solution("""true_rate_s_per_yr = 0.03
rate = true_rate_s_per_yr / 86400 / 365.25
t0 = t.mean()
phase = (t - t0) / P - 0.5 * rate * (t - t0)**2 / P**2
y_fake = model(t0 + phase * P) + np.random.default_rng(0).normal(0, np.std(y - model(t)), len(t))

m = fit_shape(t, y_fake, P)          # P is already the refined period
OCf = np.array([o_minus_c(t[s], y_fake[s], m, P) for s in S])
cf = np.polyfit(T - T.mean(), OCf, 2)
print("put in:", true_rate_s_per_yr, " got back:", 2 * cf[0] * P * 86400 * 365.25, "s/yr")""")

md("""## 8. Your turn to explore
- Try other new candidates. Contact binaries (P under ~0.5 d) are the merger candidates:
  `435201400060396` (P 0.5363), `383202100037997` (P 1.3545), `435205200132986` (P 2.8499).
- The full list is `results/bulk_wide_final_candidates.csv` (rows with `eye == "convincing"`
  and `status == "NEW CANDIDATE"`; the period is in column `P1`).
- Our MH period might be **half** the true period for eclipsing binaries (two eclipses per orbit
  look alike). If the fold looks odd, try `2 * P`.
- Questions to think about: How many seasons do you need before a parabola means anything?
  What would a **third star** orbiting the pair do to O − C? (Hint: it is not a parabola.)""")
code("""# scratch space""")

nb = nbf.v4.new_notebook(); nb.cells = C
nb.metadata["kernelspec"] = {"name": "python3", "display_name": "Python 3"}
nbf.write(nb, OUT)
print("wrote", OUT)
