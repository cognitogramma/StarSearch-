"""Write demo/live_mh.ipynb: the live-coding MH script as five Colab cells, with talking points."""
from pathlib import Path
import nbformat as nbf
OUT = Path(__file__).resolve().parents[1] / "demo" / "live_mh.ipynb"
C = []
md = lambda s: C.append(nbf.v4.new_markdown_cell(s.strip()))
code = lambda s: C.append(nbf.v4.new_code_cell(s.strip()))
md("""# Finding a star's period with Metropolis–Hastings
[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/cognitogramma/starsearch-/blob/main/demo/live_mh.ipynb)

MH needs two things: a **target** I can evaluate up to a constant, and a **proposal**.
So I write the target first, look at it, and let what I see decide the proposal.""")
code("""import numpy as np
import matplotlib.pyplot as plt
rng = np.random.default_rng(3)""")
md("""## 1. Data
A fake star with period 2.7 days, seen once a night on 40 of 60 nights, noise 0.5. I know the answer, so I can grade the sampler.""")
code("""t = np.sort(rng.choice(60, 40, replace=False)) + rng.uniform(0, 0.2, 40)
y = 0.6 * np.sin(2 * np.pi * t / 2.7) + rng.normal(0, 0.5, 40)
plt.plot(t, y, "o"); plt.xlabel("day"); plt.ylabel("brightness"); plt.show()""")
md("""## 2. The target: $\\pi(f) = C \\times \\text{prior}(f) \\times \\text{likelihood}(f)$
- One sample is a **frequency** $f$ (peaks are all about 1/span wide in frequency).
- **Prior:** flat on 0.02–1.5 cycles/day, hence the `-inf`.
- **Likelihood:** a wave plus Gaussian noise, so log = −misfit/2; the best $a, b, c$ come from least squares.
- **No constant $C$:** it needs a sum over every $f$, and MH only uses ratios.""")
code("""def log_target(f):
    if f < 0.02 or f > 1.5:
        return -np.inf
    X = np.column_stack([np.sin(2*np.pi*f*t), np.cos(2*np.pi*f*t), np.ones(40)])
    abc = np.linalg.lstsq(X, y, rcond=None)[0]
    return -np.sum((y - X @ abc)**2) / (2 * 0.5**2)""")
md("""## 3. Look at the target
Only possible because it is one-dimensional, so this is my answer key.
Two facts decide the proposal: the peaks are **narrow** (about 1/60 wide), and there are **several** (daily aliases at 1 − f and 1 + f).""")
code("""grid = np.linspace(0.02, 1.5, 20000)
lg = np.array([log_target(f) for f in grid])
exact = np.exp(lg - lg.max()); exact /= exact.sum() * (grid[1] - grid[0])
plt.plot(grid, exact, "k"); plt.xlabel("frequency f (cycles/day)"); plt.show()""")
md("""## 4. Metropolis–Hastings: propose, compare, accept or stay, record
- **Step** about a peak's width, because the peaks are narrow.
- **20% jumps**, because there are several peaks and small steps get stuck.
- Both moves are symmetric, so no Hastings correction. Accepting with min(1, ratio) means $C$ cancels.
- Rejected moves are **recorded again**: that is how good spots get their weight. Start deliberately bad at f = 1.2.""")
code("""step, f, lp, chain = 0.4 / 60, 1.2, log_target(1.2), []
for i in range(100000):
    if rng.random() < 0.2:
        f_new = rng.uniform(0.02, 1.5)
    else:
        f_new = f + step * rng.normal()
    lp_new = log_target(f_new)
    if np.log(rng.random()) < lp_new - lp:
        f, lp = f_new, lp_new
    chain.append(f)
plt.plot(chain, lw=0.5); plt.xlabel("step"); plt.ylabel("f"); plt.show()""")
md("""## 5. Check against the target
Drop the warm-up and compare the histogram with the target.""")
code("""kept = np.array(chain[20000:])
plt.hist(kept, bins=np.arange(0.02, 1.5, 0.004), density=True, label="MH")
plt.plot(grid, exact, "k", lw=1, label="target"); plt.legend(); plt.show()
main = kept[abs(kept - grid[exact.argmax()]) < 0.01]
print(f"period: {1/np.median(main):.3f} days (true 2.7)")""")
md("""## What if…
| Change | What happens |
|---|---|
| `0.2` → `0` (no jumps) | The chain stays on the first peak it finds: stationary ≠ converged. |
| `step` × 100 | Almost every move is rejected. |
| Only record accepted moves | The histogram stops matching the target. |
| Why not just use the grid? | Real stars have ~40,000 peaks, far narrower: that is where MH earns its keep. |""")
nb = nbf.v4.new_notebook(cells=C)
nb.metadata.update({"colab": {"provenance": []}, "kernelspec": {"name": "python3", "display_name": "Python 3"}})
nbf.write(nb, OUT); print("wrote", OUT)
