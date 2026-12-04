"""
Find how fast a star blinks, with Metropolis–Hastings.
A beginner's version of StarSearch, in about 60 lines.

Run it:   python beginner_mh.py
Needs:    numpy and matplotlib   (pip install numpy matplotlib)

The story
---------
A star gets brighter and dimmer in a repeating cycle. We only see it on a few nights,
and every measurement is a bit noisy. We want the PERIOD: how many days one cycle takes.

We take a random walk over possible periods. Good periods (ones that fit the data well)
get visited often, bad ones rarely. Counting where the walker spends its time tells us
the answer, and how sure we can be.
"""
import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(1)          # change the 1 to get a different random star

# ---------------------------------------------------------------- Step 1: make a fake star
TRUE_PERIOD = 2.7                       # days. We pretend we don't know this.
NOISE = 0.3                             # how noisy each measurement is

days = np.sort(rng.uniform(0, 60, 80))  # 80 measurements at random times over 60 days
brightness = np.sin(2 * np.pi * days / TRUE_PERIOD) + rng.normal(0, NOISE, days.size)


# ---------------------------------------------------------------- Step 2: score a guess
def score(period):
    """How well does a wave with this period fit the data? Higher is better.

    For this period we find the best wave (its height and timing) with least squares,
    then measure the misfit. The score is the log of the likelihood: -misfit / 2.
    """
    if period < 0.5 or period > 10:     # we only allow periods between 0.5 and 10 days
        return -np.inf                  # minus infinity = "impossible"
    wave = np.column_stack([np.sin(2 * np.pi * days / period),
                            np.cos(2 * np.pi * days / period),
                            np.ones_like(days)])
    best_fit, *_ = np.linalg.lstsq(wave, brightness, rcond=None)
    misfit = np.sum((brightness - wave @ best_fit) ** 2) / NOISE**2
    return -misfit / 2


# ---------------------------------------------------------------- Step 3: the random walk
N_STEPS = 20000
STEP_SIZE = 0.01                        # how far (in days) each proposed move goes
JUMP_CHANCE = 0.05                      # sometimes jump anywhere, so we can't get stuck

period = 5.0                            # start from a deliberately bad guess
current = score(period)
visited = []
accepted = 0

for step in range(N_STEPS):
    # 1. Propose a new period: usually a small step, sometimes a big jump.
    if rng.random() < JUMP_CHANCE:
        new_period = rng.uniform(0.5, 10)
    else:
        new_period = period + rng.normal(0, STEP_SIZE)

    # 2. Compare. A better guess is always accepted; a worse one only sometimes.
    new = score(new_period)
    chance_to_move = np.exp(min(0, new - current))  # = min(1, likelihood ratio)

    # 3. Move, or stay where we are.
    if rng.random() < chance_to_move:
        period, current = new_period, new
        accepted += 1

    # 4. Record where we are (even if we stayed).
    visited.append(period)

# ---------------------------------------------------------------- Step 4: read the answer
kept = np.array(visited[N_STEPS // 5:])          # drop the first 20% (the warm-up)
low, middle, high = np.percentile(kept, [2.5, 50, 97.5])
print(f"Accepted {accepted / N_STEPS:.0%} of the proposed moves")
print(f"Period: {middle:.3f} days (95% sure it is between {low:.3f} and {high:.3f})")
print(f"The true period was {TRUE_PERIOD} days")

fig, ax = plt.subplots(1, 3, figsize=(14, 3.8))
ax[0].plot(days, brightness, "o", ms=4)
ax[0].set(title="What we measured", xlabel="day", ylabel="brightness")
ax[1].plot(visited, lw=0.6)
ax[1].axhline(TRUE_PERIOD, color="red", ls="--", label="true period")
ax[1].set(title="Where the walker went", xlabel="step", ylabel="period (days)")
ax[1].legend()
ax[2].hist(kept, bins=60, color="tab:orange")
ax[2].axvline(TRUE_PERIOD, color="red", ls="--")
ax[2].set(title="How often each period was visited", xlabel="period (days)")
plt.tight_layout()
plt.show()

# ---------------------------------------------------------------- Try it yourself
# 1. Set JUMP_CHANCE = 0. Does the walker still find 2.7 days from a start of 5.0?
# 2. Make STEP_SIZE 0.0001 or 1.0. What happens to the acceptance rate and the trace?
# 3. Raise NOISE to 1.0. Does the histogram get wider? Why?
# 4. Use only 20 measurements instead of 80. How sure are we now?
