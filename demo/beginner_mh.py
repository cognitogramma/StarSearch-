"""
StarSearch for beginners: find how fast a star blinks with Metropolis–Hastings.

Run it:   python beginner_mh.py
Needs:    numpy and matplotlib   (pip install numpy matplotlib)

Metropolis–Hastings (MH) is a way to draw samples from a probability distribution, the TARGET.
So the first question is always: what is the target? This script answers that first (Part 2),
looks at it (Part 3), and only then builds the chain (Part 4). Every choice in the chain is
explained by something we saw in the target. Part 5 checks the chain against the target.
"""
import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(3)            # change the number for a different random star

# =============================================================================
# Part 1. The data: a fake star, so we know the right answer
# =============================================================================
TRUE_PERIOD = 2.7                         # days. The program does not get to see this.
NOISE = 0.5                               # size of the error on each measurement

# A telescope on the ground sees the star at night only: one visit on each of 40 nights.
nights = np.sort(rng.choice(60, 40, replace=False))
days = nights + rng.uniform(0, 0.2, 40)
brightness = 0.6 * np.sin(2 * np.pi * days / TRUE_PERIOD) + rng.normal(0, NOISE, 40)
SPAN = days.max() - days.min()            # how many days the data cover

# =============================================================================
# Part 2. The target distribution
# =============================================================================
# One sample is one FREQUENCY f (cycles per day). The period is P = 1/f.
#
#     target(f)  =  C  x  prior(f)  x  likelihood(f)
#
# Choice 1: sample frequency, not period.
#   A peak in this target is about 1/SPAN wide in frequency, whatever the period. In period
#   the peaks for short periods are very narrow and for long periods very wide, so a single
#   step size could not suit them all.
#
# Choice 2: the prior is flat between F_MIN and F_MAX (periods from 0.67 to 50 days).
#   Before seeing the data we treat every frequency in this range as equally likely.
#
# Choice 3: the likelihood assumes a repeating wave plus Gaussian noise.
#   brightness = a sin(2 pi f t) + b cos(2 pi f t) + c + noise.
#   For each f we use the best a, b, c (least squares), so the target depends on f alone.
#   Gaussian noise makes the log-likelihood equal to -misfit / 2.
#
# Choice 4: we never compute C.
#   C makes the total probability 1, and finding it means adding up the target over every
#   possible frequency. MH only uses RATIOS target(f_new) / target(f), and C cancels.
F_MIN, F_MAX = 0.02, 1.5


def log_prior(f):
    return 0.0 if F_MIN <= f <= F_MAX else -np.inf     # log(0) = -infinity: not allowed


def log_likelihood(f):
    wave = np.column_stack([np.sin(2 * np.pi * f * days),
                            np.cos(2 * np.pi * f * days),
                            np.ones_like(days)])
    best_abc, *_ = np.linalg.lstsq(wave, brightness, rcond=None)
    misfit = np.sum((brightness - wave @ best_abc) ** 2) / NOISE**2
    return -misfit / 2


def log_target(f):
    """log of prior x likelihood. This is the target, minus the unknown constant log C."""
    lp = log_prior(f)
    return lp if lp == -np.inf else lp + log_likelihood(f)   # outside the range: stop early


# =============================================================================
# Part 3. Look at the target before sampling it
# =============================================================================
# Our target has one dimension, so we CAN evaluate it on a fine grid and normalise it.
# That gives an answer key to grade MH with. (Real problems with many unknowns cannot do this.)
grid = np.linspace(F_MIN, F_MAX, 20000)
log_values = np.array([log_target(f) for f in grid])
answer_key = np.exp(log_values - log_values.max())
answer_key /= np.sum(answer_key) * (grid[1] - grid[0])   # area under the curve = 1

peak_width = 1 / SPAN
print(f"The data cover {SPAN:.0f} days, so each peak is about 1/{SPAN:.0f} = {peak_width:.3f} cycles/day wide.")
print(f"That is about 1/{(F_MAX - F_MIN) / peak_width:.0f} of the range we search.")
print("What the target shows, and the choice it leads to:")
print("  - peaks are narrow      -> small steps must be about the size of a peak")
print("  - several peaks compete -> small steps get stuck, so we also allow big jumps")

# =============================================================================
# Part 4. Metropolis–Hastings, with each choice explained by the target
# =============================================================================
N_STEPS = 100000           # about 5 seconds
STEP = 0.4 * peak_width     # Choice 5: steps comparable to a peak's width.
                            #   Much smaller: crawls. Much bigger: almost always leaves the peak, rejected.
JUMP_CHANCE = 0.2           # Choice 6: 20% of moves jump anywhere in the range, to reach the other peaks.
                            #   Peaks cover only a tiny part of the range, so most jumps land on low ground
                            #   and are rejected. We need many jumps for a few to land on a peak.
                            #   Both kinds of move are symmetric (A->B as likely as B->A), so the
                            #   plain Metropolis rule below is correct without a Hastings correction.
f = 1.2                     # Choice 7: start somewhere deliberately bad; it must not matter.
current = log_target(f)
chain = []
accepted = 0

for step in range(N_STEPS):
    # Propose
    if rng.random() < JUMP_CHANCE:
        f_new = rng.uniform(F_MIN, F_MAX)
    else:
        f_new = f + rng.normal(0, STEP)
    # Compare: chance to move = min(1, target(f_new) / target(f)). C cancels in this ratio.
    new = log_target(f_new)
    if np.log(rng.random()) < new - current:      # same test, done with logs to avoid overflow
        f, current = f_new, new                   # accept: move
        accepted += 1
    chain.append(f)                               # Choice 8: record f even after a rejection.
                                                  #   Staying put is how a good spot gets extra weight.
chain = np.array(chain)
kept = chain[N_STEPS // 5:]                       # Choice 9: drop the first 20% while it travels from the start.

# =============================================================================
# Part 5. Check the chain against the target
# =============================================================================
best = grid[np.argmax(answer_key)]
near_best = np.abs(grid - best) < peak_width / 2
exact_share = np.sum(answer_key[near_best]) * (grid[1] - grid[0])
mh_share = np.mean(np.abs(kept - best) < peak_width / 2)
low, mid, high = np.percentile(1 / kept[np.abs(kept - best) < peak_width / 2], [2.5, 50, 97.5])

print(f"\nAccepted {accepted / N_STEPS:.0%} of proposed moves")
print(f"Tallest peak: period {mid:.3f} days (95% range {low:.3f} to {high:.3f}); true period {TRUE_PERIOD}")
print(f"Probability in that peak: answer key {exact_share:.0%}, MH {mh_share:.0%}")

fig, ax = plt.subplots(2, 2, figsize=(13, 7))
ax[0, 0].plot(days, brightness, "o", ms=4)
ax[0, 0].set(title="Part 1. What we measured", xlabel="day", ylabel="brightness")
ax[0, 1].plot(grid, answer_key, "k", lw=1)
ax[0, 1].axvline(1 / TRUE_PERIOD, color="red", ls="--", label="true frequency")
ax[0, 1].set(title="Part 3. The target distribution", xlabel="frequency f (cycles/day)")
ax[0, 1].legend()
ax[1, 0].plot(chain, lw=0.5)
ax[1, 0].axhline(1 / TRUE_PERIOD, color="red", ls="--")
ax[1, 0].axvspan(0, N_STEPS // 5, color="0.9", label="warm-up (dropped)")
ax[1, 0].set(title="Part 4. Where the chain went", xlabel="step", ylabel="frequency f")
ax[1, 0].legend()
ax[1, 1].hist(kept, bins=np.arange(F_MIN, F_MAX, peak_width / 4), density=True, color="tab:orange", label="MH samples")
ax[1, 1].plot(grid, answer_key, "k", lw=1, label="target (answer key)")
ax[1, 1].set(title="Part 5. Samples vs target", xlabel="frequency f (cycles/day)")
ax[1, 1].legend()
plt.tight_layout()
plt.show()

# =============================================================================
# Try it yourself: each exercise tests one choice
# =============================================================================
# 1. JUMP_CHANCE = 0 (choice 6). Does the chain still reach the tallest peak from f = 1.2?
# 2. STEP = 0.01 * peak_width or 20 * peak_width (choice 5). Watch the acceptance rate.
# 3. Change the prior to F_MAX = 0.5 (choice 2). What happens to peaks outside the range?
# 4. Use NOISE = 1.0 in log_likelihood but keep the data the same (choice 3). Do the peaks get wider?
# 5. Delete chain.append(f) from the rejection case, recording only accepted moves (choice 8).
#    Does the histogram still match the target?
