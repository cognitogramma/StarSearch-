# Writing the MH script live

The script to type is `live_mh.py` (about 30 lines). `beginner_mh.py` is the long, fully commented version to study from.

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
