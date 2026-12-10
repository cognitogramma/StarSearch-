# StarSearch live demo

Everything for the live demo is on this page: how to open it, the code to type, what to say, and answers to likely questions.

## Before you start
- **Open:** `demo/live_mh.ipynb` in Colab (the "Open in Colab" badge at the top, or *File → Upload notebook*). Keep the first cell (imports) and clear the five code cells, so you type them live.
- **Fallback:** `demo/live_mh.py` is the same code as one script: `python demo/live_mh.py`. The filled-in notebook is your answer key.
- **Study version:** `demo/beginner_mh.py` explains every line in comments.
- **Setup cell (already there):**
```python
import numpy as np
import matplotlib.pyplot as plt
rng = np.random.default_rng(3)
```

**The one idea to say first:** "MH needs two things: a target I can evaluate up to a constant, and a proposal. So I write the target first, look at it, and let what I see decide the proposal."

Type it in five blocks. After each block, run it and say the line under "Say".

## Block 1: data (3 lines)
```python
t = np.sort(rng.choice(60, 40, replace=False)) + rng.uniform(0, 0.2, 40)
y = 0.6 * np.sin(2 * np.pi * t / 2.7) + rng.normal(0, 0.5, 40)
```
**Say:** "A fake star with period 2.7 days, seen once a night on 40 of 60 nights, with noise 0.5. I know the answer, so I can grade the sampler."

## Block 2: the target (the heart of it)
```python
def log_target(f):
    if f < 0.02 or f > 1.5: return -np.inf
    X = np.column_stack([np.sin(2*np.pi*f*t), np.cos(2*np.pi*f*t), np.ones(40)])
    abc = np.linalg.lstsq(X, y, rcond=None)[0]
    return -np.sum((y - X @ abc)**2) / (2 * 0.5**2)
```
**Say, one choice per line:**
- One sample is a **frequency**, not a period, because peaks are all about 1/(time span) wide in frequency.
- **Prior:** flat on 0.02 to 1.5 cycles per day, which is where the `-inf` comes from.
- **Likelihood:** a wave plus Gaussian noise, so the log is −misfit/2. For each f the best a, b, c come from least squares.
- **No constant C.** It would need a sum over every f, and MH only uses ratios.

## Block 3: look at the target
```python
grid = np.linspace(0.02, 1.5, 20000)
lg = np.array([log_target(f) for f in grid])
exact = np.exp(lg - lg.max()); exact /= exact.sum() * (grid[1] - grid[0])
```
Plot it with `plt.plot(grid, exact)`.

**Say:** "Two facts decide my proposal. The peaks are narrow, about 1/60 wide. And there are several: observing once a night makes aliases at 1 − f and 1 + f. I can only draw this because the problem is one-dimensional, so it's my answer key."

## Block 4: Metropolis–Hastings (memorise: propose, compare, accept or stay, record)
```python
step, f, lp, chain = 0.4 / 60, 1.2, log_target(1.2), []
for i in range(100000):
    f_new = rng.uniform(0.02, 1.5) if rng.random() < 0.2 else f + step * rng.normal()
    lp_new = log_target(f_new)
    if np.log(rng.random()) < lp_new - lp:
        f, lp = f_new, lp_new
    chain.append(f)
```
**Say:**
- The **step** is about a peak's width, because the peaks are narrow.
- **20% jumps**, because there are several peaks and small steps get stuck.
- Both moves are **symmetric**, so no Hastings correction is needed.
- The comparison is in logs. It's the same as accepting with probability min(1, ratio), and C cancels.
- Rejected moves are **recorded again**, which is how good spots get their weight.
- The start, f = 1.2, is deliberately bad.

## Block 5: check
```python
kept = np.array(chain[20000:])
plt.hist(kept, bins=np.arange(0.02, 1.5, 0.004), density=True); plt.plot(grid, exact, "k"); plt.show()
```
**Say:** "Drop the warm-up, then compare the histogram with the target. They match, and the main peak gives about 2.73 days, against a true 2.7."


## Questions during the demo
Say the short answer first; add the rest if they want more.

**1. What are we sampling?**  
*One frequency f.* One sample is one frequency f, in cycles per day; the period is 1/f. The 40 measurements stay fixed. What the chain moves around is our guess for the frequency.

**2. What is the target distribution?**  
*π(f) = C × prior(f) × likelihood(f).* The posterior over frequency. Prior: flat on 0.02–1.5 cycles per day (periods 0.67–50 days). Likelihood: how well a sine wave at f fits the data with Gaussian noise, so log-likelihood = −misfit/2. C is a constant we never compute.

**3. Why frequency and not period?**  
*Peaks are equally wide in f.* In frequency every peak is about 1 / time span wide. In period, short periods give very narrow peaks and long periods very wide ones, so one step size could not suit them all.

**4. Why not compute the posterior directly?**  
*C cancels in MH.* Normalising needs C, a sum over every frequency. MH only uses the ratio π(f′)/π(f), so C cancels. Here it is one-dimensional, so a grid works as an answer key; real stars have tens of thousands of very narrow peaks.

**5. What happens to a, b and c?**  
*Fitted (integrated out) for each f.* They set the wave's height, timing and mean brightness. For each f we fit the best a, b, c by least squares, so the target depends on f alone. The exact version integrates them out, adding a small log-det term.

**6. What is the proposal?**  
*80% small steps, 20% jumps.* 80%: a small Gaussian step about one peak's width. 20%: a jump to a random frequency anywhere in the range. Both are symmetric, so no Hastings correction is needed.

**7. What is the acceptance rule?**  
*min(1, π(f′)/π(f)).* Accept with probability min(1, π(f′)/π(f)). Uphill moves are always accepted; downhill moves only sometimes.

**8. Why record f again after a rejection?**  
*That is how good spots get weight.* Staying put is how a good frequency gets its extra weight. If you skip it, the histogram no longer matches the target.

**9. How do you know it worked?**  
*Histogram matches the exact curve.* Drop the first 20% as warm-up, compare the histogram with the exact curve, and the period comes out at about 2.73 days against a true 2.7.

**10. Why do we need the jumps?**  
*Several peaks trap small steps.* Observing once a night creates alias peaks. Small steps get stuck on the first peak they reach. Show it: set the jump chance to 0 and rerun.

**If you remember one sentence:** we sample the frequency, and the target is prior times likelihood over frequency, known only up to a constant, which is exactly what MH can handle.

## If they ask "what if…"
| Change | What happens (you can show it live) |
|---|---|
| `0.2` → `0` (no jumps) | The chain stays on whichever peak it reaches first. Stationary isn't the same as converged. |
| `step` × 100 | Almost every move is rejected and the histogram fills in slowly. |
| Don't record rejections | The histogram stops matching the target. |
| Why not just use the grid? | Here we can. Real stars have ~40,000 peaks thousands of times narrower, and that's where MH earns its keep. |

## Practice plan
1. Type it from this page twice.
2. Type it from the five block names only: data, target, look, MH, check.
3. Then type it from nothing, saying the lines out loud.

If you blank out, the four words *propose, compare, accept or stay, record* rebuild block 4.
