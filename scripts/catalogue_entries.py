"""Draft VSX catalogue entries for the new variable-star candidates.

Usage: python scripts/catalogue_entries.py
Input:  results/known_check_wide.csv (the candidates that passed every "is it known?" check),
        their DR24 r-band light curves (results/bulk*/candidates/<oid>.npz, t = HMJD),
        candidate tables results/bulk_final_candidates.csv, results/bulk_north_final_candidates.csv.
Output: results/catalogue/catalogue.csv, results/catalogue/README.md, results/catalogue/figs/<oid>.png

Per star:
  1. Period: phase-dispersion minimisation (binned folded scatter) on a fine frequency grid
     around the sampler's top period P1 and around 2*P1.
  2. Orbital or not: fold at 2*P1 and compare the two halves bin by bin. Unequal halves mean
     the two minima differ, so the true period is 2*P1 (an eclipsing binary).
  3. Shape: rise fraction (time from minimum to maximum, as a fraction of the cycle) and the
     fraction of the cycle spent near maximum brightness. A fast rise (< 0.4) is the pulsator
     signature; a long flat maximum with a short dip is a detached eclipsing binary (EA).
  4. Epoch: time of minimum (binaries) or maximum (pulsators), parabola on the binned fold,
     as HJD (ZTF's hmjd is heliocentric, UTC).
  5. Range: brightest and faintest binned-profile levels, ZTF r.
  6. Gaia DR3 cross-identification by position (CfA VizieR mirror; the stored IDs lost digits).
The automatic type is only a suggestion from these numbers; results/catalogue/eye_review.csv
records the verdict after looking at each fold (it overrides type and P/2P). Every entry still needs a look by eye
and a search of the live VSX before submission."""
import glob, json, os, time, urllib.parse, urllib.request
import numpy as np, pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from astropy.coordinates import SkyCoord
import astropy.units as u

OUT = "results/catalogue"
NB = 50                                   # bins in the folded profile


def load_lc(oid):
    for p in glob.glob(f"results/*/candidates/{oid}.npz"):
        z = np.load(p)
        return z["t"], z["y"].astype(float), z["e"].astype(float), float(z["ra"]), float(z["dec"])
    return None


def profile(t, y, P, T0=0.0, nb=NB):
    ph = ((t - T0) / P) % 1.0
    idx = np.minimum((ph * nb).astype(int), nb - 1)
    n = np.bincount(idx, minlength=nb)
    med = np.array([np.median(y[idx == b]) if n[b] >= 3 else np.nan for b in range(nb)])
    err = np.array([1.2533 * np.std(y[idx == b]) / np.sqrt(n[b]) if n[b] >= 3 else np.nan for b in range(nb)])
    return med, err, ph, idx


def pdm_theta(t, y, P, nb=100):
    ph = (t / P) % 1.0
    idx = np.minimum((ph * nb).astype(int), nb - 1)
    n = np.bincount(idx, minlength=nb); s = np.bincount(idx, y, nb); s2 = np.bincount(idx, y * y, nb)
    ok = n > 1
    within = (s2[ok] - s[ok] ** 2 / n[ok]).sum()
    return within / ((y - y.mean()) ** 2).sum()


def refine(t, y, P):
    T = t.max() - t.min(); f0 = 1.0 / P
    fg = f0 + np.linspace(-1.5, 1.5, 601) / T
    th = np.array([pdm_theta(t, y, 1.0 / f) for f in fg])
    i = int(np.argmin(th)); lim = th[i] + 0.05 * (1 - th[i]); ok = np.where(th <= lim)[0]
    f = fg[i]; df = (fg[ok.max()] - fg[ok.min()]) / 2
    return 1.0 / f, df / f ** 2, float(th[i])


def extremum_epoch(t, y, P, faint):
    """Time of minimum light (faint=True) or maximum, from a parabola on the binned fold."""
    nb = 100
    med, _, _, _ = profile(t, y, P, nb=nb)
    k = int(np.nanargmax(med) if faint else np.nanargmin(med))
    sel = [(k + j) % nb for j in range(-3, 4)]
    xs = np.array([(k + j + 0.5) / nb for j in range(-3, 4)]); ys = med[sel]; ok = np.isfinite(ys)
    a, b, _ = np.polyfit(xs[ok], ys[ok], 2)
    ph0 = (-b / (2 * a)) % 1 if a != 0 else (k + 0.5) / nb
    n_mid = np.round(np.median(t) / P - ph0)
    return (n_mid + ph0) * P


def halves_sigma(t, y, P):
    """Max significance of the difference between the two halves of the fold at 2P (per bin)."""
    med, err, _, _ = profile(t, y, 2 * P, nb=2 * NB)
    d = (med[:NB] - med[NB:]) / np.hypot(err[:NB], err[NB:])
    d = d[np.isfinite(d)]
    # biggest of the minimum-region differences matters most: report max |d| and chi2/dof
    return float(np.max(np.abs(d))), float(np.mean(d ** 2))


def shape(t, y, P, T0min):
    med, _, _, _ = profile(t, y, P, T0min)
    med = med - np.nanmin(med)                                  # 0 = brightest
    amp = np.nanmax(med)
    kmax, kmin = int(np.nanargmin(med)), int(np.nanargmax(med))
    rise = ((kmax - kmin) % NB) / NB                            # min -> max, phase
    near_max = float(np.nanmean(med < 0.2 * amp))               # fraction of cycle within 20% of max
    return float(amp), float(rise), near_max


def propose(P, sig_max, chi2, rise, near_max):
    """Type suggestion from the numbers (VSX type codes)."""
    if sig_max > 5 and chi2 > 2:                                 # two different minima: binary at 2P
        Porb = 2 * P
        if near_max > 0.6:
            return "EA", Porb, "two different minima at 2P; long flat maximum"
        return ("EW" if Porb < 1.0 else "EB"), Porb, "two different minima at 2P"
    if near_max > 0.6:
        return "EA", P, "one eclipse per cycle at P, no secondary seen (orbit may be 2P)"
    if min(rise, 1 - rise) < 0.40 and rise < 0.5:              # fast rise, slow decline
        if P < 0.25:
            return "DSCT", P, "fast rise, slow decline"
        return ("RRC" if P < 0.45 else "RRAB"), P, "fast rise, slow decline"
    if P < 0.5:                                                  # symmetric, short: contact binary, equal minima
        return "EW", 2 * P, "symmetric; equal minima, so orbit = 2P"
    return "VAR", P, "symmetric, cannot tell binary (2P) from rotation/ellipsoidal (P)"


def gaia(ra, dec):
    q = urllib.parse.urlencode({"-source": "I/355/gaiadr3", "-c": f"{ra:.6f} {dec:+.6f}", "-c.rs": "3",
                                "-out": "Source,Gmag,BP-RP,Plx,e_Plx,RUWE", "-out.add": "_r", "-sort": "_r"})
    for attempt in range(3):
        try:
            txt = urllib.request.urlopen("https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?" + q, timeout=60).read().decode()
            rows = [l.split("\t") for l in txt.splitlines() if l and not l.startswith("#")]
            data = [r for r in rows[3:] if len(r) >= 7 and r[1].strip()]
            if not data:
                return {}
            r = data[0]
            f = lambda s: float(s) if s.strip() else np.nan
            return dict(gaia_dr3=r[1].strip(), gaia_sep=f(r[0]), G=f(r[2]), bp_rp=f(r[3]), plx=f(r[4]),
                        e_plx=f(r[5]), ruwe=f(r[6]), n_gaia_3as=len(data))
        except Exception:
            time.sleep(3 * (attempt + 1))
    return {}


def name(ra, dec):
    c = SkyCoord(ra * u.deg, dec * u.deg)
    h = c.ra.to_string(u.hour, sep="", precision=2, pad=True)
    d = c.dec.to_string(sep="", precision=1, alwayssign=True, pad=True)
    return f"ZTF J{h}{d}", c.to_string("hmsdms", sep=":", precision=2)


def plot(oid, t, y, P, T0, typ, Porb, path):
    fig, ax = plt.subplots(1, 2, figsize=(11, 3.6))
    for a_, PP, lab in ((ax[0], P, "P"), (ax[1], 2 * P, "2P")):
        ph = ((t - T0) / PP) % 1
        a_.scatter(np.r_[ph, ph + 1], np.r_[y, y], s=2, color="#2a78d6", alpha=0.45)
        med, _, _, _ = profile(t, y, PP, T0)
        x = (np.arange(NB) + 0.5) / NB
        a_.plot(np.r_[x, x + 1], np.r_[med, med], color="#111", lw=1.2)
        a_.invert_yaxis(); a_.set_xlabel("phase"); a_.spines[["top", "right"]].set_visible(False)
        a_.set_title(f"folded at {lab} = {PP:.6f} d", loc="left", fontsize=10)
    ax[0].set_ylabel("ZTF r (mag)")
    fig.suptitle(f"ZTF {oid}   proposed {typ}, period {Porb:.6f} d", x=0.01, ha="left", fontsize=11)
    fig.tight_layout(); fig.savefig(path, dpi=110); plt.close(fig)


def write_readme(df):
    df = df.sort_values(["confidence", "ra"], key=lambda c: c.map({"firm": 0, "auto": 1, "check": 2}) if c.name == "confidence" else c)
    L = ["# Catalogue of new variable-star candidates (draft VSX entries)", "",
         f"{len(df)} stars that passed every \"is it known?\" check (`results/KNOWN_CHECK.md`), measured from their",
         "ZTF DR24 r-band light curves by `scripts/catalogue_entries.py`. ZTF 435209100016718 has its own, fuller",
         "package in `results/vsx_submission/`.", "",
         "**Confidence.** `firm`: the type and period are clear from the folded light curve. `check`: look again",
         "before submitting (the note says why). A colon after a type (`EW:`) is VSX's mark for an uncertain type.", "",
         "**Before submitting any star to VSX** (your AAVSO account, your decision):", "",
         "1. Search the live VSX at the position, 10 arcsec radius (the site blocks scripts, so it is not done here).",
         "2. Look at `figs/<oid>.png`: left is the fold at P, right at 2P.",
         "3. Use the row below for the form. Epochs are HJD (UTC) of minimum light for binaries and of maximum for pulsators.",
         "   Magnitudes are ZTF r; the range is the binned folded profile (single points go deeper).", "",
         "| Name | Position (J2000) | Gaia DR3 | Type | Period (d) | Epoch HJD | Range (r) | Confidence | Note |",
         "|---|---|---|---|---|---|---|---|---|"]
    for r in df.itertuples():
        L.append(f"| {r.name} (ZTF {r.oid}) | {r.position} | {getattr(r, 'gaia_dr3', '')} | {r.type} | "
                 f"{r.period:.6f} +/- {r.period_err:.1g} | {r.epoch_hjd:.4f} ({r.epoch_kind}) | {r.r_max:.2f} - {r.r_min:.2f} | "
                 f"{r.confidence} | {r.note} |")
    L += ["", "Columns of `catalogue.csv` also include the automatic suggestion, the shape measures (rise fraction,",
          "fraction of the cycle near maximum, half-vs-half test at 2P), PDM theta at P and 2P, Gaia G, BP-RP,",
          "parallax and RUWE, and the share of light from Gaia neighbours (`neighbour_light`)."]
    open(f"{OUT}/README.md", "w").write("\n".join(L) + "\n")


def main():
    os.makedirs(f"{OUT}/figs", exist_ok=True)
    k = pd.read_csv("results/known_check_wide.csv", dtype={"oid": "int64"})
    cand = pd.concat([pd.read_csv(f, dtype={"oid": "int64"}) for f in
                      ("results/bulk_final_candidates.csv", "results/bulk_north_final_candidates.csv")])
    cand = cand.drop_duplicates("oid").set_index("oid")
    rv = f"{OUT}/eye_review.csv"
    review = pd.read_csv(rv, dtype={"oid": "int64"}).set_index("oid") if os.path.exists(rv) else pd.DataFrame()
    rows = []
    for oid in k.oid:
        lc = load_lc(oid)
        if lc is None or oid not in cand.index:
            print("no light curve here (has its own package?):", oid); continue
        t, y, e, ra, dec = lc
        c = cand.loc[oid]
        P, sP, th = refine(t, y, float(c.P1))
        P2, sP2, th2 = refine(t, y, 2 * P)
        sig_max, chi2 = halves_sigma(t, y, P)
        Tmin = extremum_epoch(t, y, P, faint=True)
        amp, rise, near_max = shape(t, y, P, Tmin)
        typ, Porb, why = propose(P, sig_max, chi2, rise, near_max)
        use2 = abs(Porb - 2 * P) < 1e-9
        auto = f"{typ} at {'2P' if use2 else 'P'}"
        conf = "auto"
        if oid in review.index:                                  # look by eye overrides the suggestion
            rv = review.loc[oid]
            typ, use2, why, conf = rv.type, rv.use == "2P", rv.note, rv.confidence
        elif typ == "EA" and not use2:
            why += "; equal eclipses would make the orbit 2P"
        Pfin, sPfin = (P2, sP2) if use2 else (P, sP)
        faint = not typ.startswith(("DSCT", "RR", "CW"))
        T0 = extremum_epoch(t, y, Pfin, faint=faint)
        med, _, _, _ = profile(t, y, Pfin, T0)
        fine, _, _, _ = profile(t, y, Pfin, T0, nb=200)            # narrow eclipses need fine bins for the depth
        nm, pos = name(ra, dec)
        g = gaia(ra, dec)
        rows.append(dict(oid=oid, name=nm, position=pos, ra=round(ra, 6), dec=round(dec, 6),
                         l=c.l, b=c.b, N=len(t), type=typ, confidence=conf, note=why, automatic_suggestion=auto,
                         period=round(Pfin, 7), period_err=float(f"{sPfin:.2g}"),
                         epoch_hjd=round(T0 + 2400000.5, 4), epoch_kind="min" if faint else "max",
                         r_max=round(np.nanmin(med), 2), r_min=round(max(np.nanmax(med), np.nanmax(fine)), 2),
                         amp_r=round(amp, 3), rise_frac=round(rise, 2), near_max_frac=round(near_max, 2),
                         halves_maxsig=round(sig_max, 1), halves_chi2=round(chi2, 2),
                         pdm_theta_P=round(th, 3), pdm_theta_2P=round(th2, 3), sampler_P1=c.P1,
                         eye_class=c.looks_like, neighbour_light=c.neighbour_light,
                         mjd_first=round(t.min(), 3), mjd_last=round(t.max(), 3), **g))
        plot(oid, t, y, P, T0, typ, Pfin, f"{OUT}/figs/{oid}.png")
        print(oid, typ, round(Pfin, 6), why, flush=True)
    df = pd.DataFrame(rows)
    df.to_csv(f"{OUT}/catalogue.csv", index=False)
    write_readme(df)
    print(df.type.value_counts().to_string()); print(df.confidence.value_counts().to_string())


if __name__ == "__main__":
    main()
