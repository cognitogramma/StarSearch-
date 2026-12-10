import numpy as np
import matplotlib.pyplot as plt
rng = np.random.default_rng(3)

# 1. Data: a star seen once a night on 40 nights
t = np.sort(rng.choice(60, 40, replace=False)) + rng.uniform(0, 0.2, 40)
y = 0.6 * np.sin(2 * np.pi * t / 2.7) + rng.normal(0, 0.5, 40)

# 2. Target: log of prior x likelihood over frequency f. No constant C.
def log_target(f):
    if f < 0.02 or f > 1.5:
        return -np.inf                                    # flat prior on [0.02, 1.5]
    X = np.column_stack([np.sin(2*np.pi*f*t), np.cos(2*np.pi*f*t), np.ones(40)])
    abc = np.linalg.lstsq(X, y, rcond=None)[0]           # best wave at this f
    return -np.sum((y - X @ abc)**2) / (2 * 0.5**2)      # Gaussian noise

# 3. Look at it (possible only because it is one-dimensional)
grid = np.linspace(0.02, 1.5, 20000)
lg = np.array([log_target(f) for f in grid])
exact = np.exp(lg - lg.max()); exact /= exact.sum() * (grid[1] - grid[0])

# 4. Metropolis-Hastings
step, f, lp, chain = 0.4 / 60, 1.2, log_target(1.2), []
for i in range(100000):
    if rng.random() < 0.2:
        f_new = rng.uniform(0.02, 1.5)                    # jump: reach other peaks
    else:
        f_new = f + step * rng.normal()                   # small step: about a peak width
    lp_new = log_target(f_new)
    if np.log(rng.random()) < lp_new - lp:                # accept with min(1, ratio)
        f, lp = f_new, lp_new
    chain.append(f)                                       # record even if rejected

# 5. Check against the target
kept = np.array(chain[20000:])
plt.hist(kept, bins=np.arange(0.02, 1.5, 0.004), density=True, label="MH")
plt.plot(grid, exact, "k", lw=1, label="target")
plt.xlabel("frequency f (cycles/day)"); plt.legend(); plt.show()
print("period:", 1 / np.median(kept[abs(kept - grid[exact.argmax()]) < 0.01]))
