# The live demo, explained

Notebook: `demo/MH_live_demo.ipynb`

**What it is not:** the demo doesn't search for stars or discover anything. It uses **one fake star whose answer we already know** (a 2.7-day period). Because we know the answer, and can even compute the exact posterior on a grid, we can **grade Metropolis–Hastings** and see exactly when it works and when it fails. It's StarSearch shrunk down to one star, so the method can be checked.

## How the demo works, step by step

1. **Make a fake star (section 1):** a period of 2.7 days, seen once a night on 40 of 90 nights, with a weak signal and lots of noise. By eye, the data look like random dots.
2. **Write the target (section 2):** the posterior over frequency, prior × likelihood. It scores how well a sine wave at each frequency fits the dots. The unknown constant is never computed.
3. **Compute the exact answer (section 3, not MH):** with only one unknown, we can score every frequency on a grid. This is the **answer key**. It shows three peaks: 2.69 days (44%, the true one), 1.59 days (42%, a false echo from observing once a night) and 0.73 days (5%, another echo).
4. **Run MH with small steps only (section 5):** four chains start in different places. Each gets **stuck** on the first peak it reaches. R-hat is 9.82, and one 42% peak gets 0%. Lesson: a correct chain can still be stuck.
5. **Add 5% random jumps (section 6):** the chains can now hop between peaks. R-hat is 1.16 and the shares are close to the answer key. Lesson: jumps fix trapping.
6. **Tune the step size (section 7):** tiny steps are almost always accepted but crawl; huge steps are almost always rejected. The best is about **2.4 × the peak width**, with 43% accepted and the most effective samples.
7. **Aimed jumps plus the Hastings correction (section 8):** a periodogram (not MH) finds likely frequencies, and the chain jumps there 30% of the time. The jump machine favours some spots, so the Hastings correction rebalances acceptance.
   - **With it:** R-hat 1.00, shares 46% and 40% against the exact 44% and 42%. Correct.
   - **Without it:** R-hat still 1.00, but shares 58% and 35%. Wrong. Lesson: chains can agree and still be wrong, so you need an independent check.
8. **Watch it (section 9):** an animation of the walker proposing, accepting or rejecting, while its histogram fills in the exact curve.
9. **Scale up (section 10):** the full sampler on one real ZTF star finds 2.41561 days in 2.7 seconds. Gaia DR4 gives exactly twice that, which is expected for an eclipsing binary with two similar eclipses.

## What MH contributes in the demo

- **The period with honest uncertainty:** not just "2.7 days" but "44% 2.69 days, 42% 1.59 days".
- **Proof the method is right:** its histogram matches the answer key when the chain is set up properly.
- **Visible failures:** trapping and missing corrections show exactly why the full StarSearch sampler uses several chains, aimed jumps, the Hastings correction and R-hat checks.

## How it connects to the full project

| Live demo | Full StarSearch |
|---|---|
| 1 fake star | 1.7 million real stars |
| Answer known | Answer unknown |
| 3 peaks | Tens of thousands of peaks, far narrower |
| Exact answer from a grid | Grid too slow, so MH is needed |
| Shows *why* each choice matters | Uses those choices to find 38 candidates |

**One sentence:** the live demo is StarSearch on one fake star where we know the answer. It lets us grade Metropolis–Hastings against the exact posterior and show why each choice in our full sampler matters: jumps, step size, aimed jumps and the Hastings correction.
