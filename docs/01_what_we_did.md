# What we did

We used public brightness measurements from the **Zwicky Transient Facility (ZTF)**
for about **1.7 million stars**. ZTF is a telescope at Palomar Observatory, and its data
run from 2018 onward. We didn't observe anything ourselves, and the main data set is not Gaia.

1. **Screen.** A fast periodogram picked out about 11,000 stars whose brightness rises and falls
   in a regular cycle.
2. **Measure.** For each of those stars, **Metropolis–Hastings** sampled the possible periods.
   This gave the most likely period and how certain we can be of it. MH samples *periods for
   one star*, not stars from the sky.
3. **Vet.** We ruled out fake signals from the Moon, the daily cycle, the seasons and nearby stars.
   We also required the same period in both halves of the data, and checked every light curve by eye.
4. **Check if known.** We searched the catalogues of known variable stars:
   - **Known stars** came back with matching periods, which validates the method.
   - **38 stars** weren't in any catalogue we checked. They're candidate new variable stars:
     24 eclipsing binaries and 14 contact binaries or pulsators.

The catalogue check sorts *known* from *new*. Every star that reached it was already variable.

**Caveat:** "not listed" means not in the catalogues we searched. Most candidates still need a
search on the live VSX site, the International Variable Star Index, and a check against Gaia DR4.

| Step | Stars |
|---|---|
| Searched | ≈1.68 million |
| Strong repeating signal, analysed with MH | ≈11,000 |
| Passed every check, not catalogued | 38 |
