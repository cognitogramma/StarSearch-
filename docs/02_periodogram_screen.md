# The periodogram screen

**What it is.** For one star, the periodogram asks, for every possible period from hours to
months: *"If the star repeated every X days, how well would a smooth wave fit its measurements?"*
A star that really repeats gives one tall spike. A non-variable star gives only noise.

**The method.** We used **Lomb–Scargle**, the standard method for unevenly spaced data, with a
fast implementation (`nifty-ls`). The data are uneven because telescopes can't observe in daylight
or bad weather. Each star takes a fraction of a second.

**Pass criteria** (`scripts/bulk_scan.py`). A star passed only if all of these held:
- the false-alarm probability of the top spike was below 10⁻¹⁰;
- a repeating model beat a constant-brightness model by a wide margin (log Bayes factor > 20);
- the brightness changed by at least 0.03 mag (about 3%);
- the period wasn't tied to the calendar (see [03](03_fake_signals.md)).

**Why it comes before MH.**
- **Speed.** The screen is fast but gives only a best guess. MH is slow, but it gives the
  uncertainty and shows competing periods.
- **It feeds MH.** The periodogram's spikes, plus their aliases and harmonics, are where the MH
  chain's "smart jumps" land. Without them the chain gets stuck on the wrong peak.
