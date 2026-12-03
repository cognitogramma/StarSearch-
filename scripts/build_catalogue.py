"""Build the AKDH catalogue of candidate new variable stars (catalogue/AKDH_candidates_v1.csv).

Sources: the 10 + 27 candidates marked NEW in the bulk and northern scans, and the first
candidate from the discovery scan (ZTF 435209100016718). Designations follow the IAU
convention: acronym + "J" + J2000 coordinates, truncated (not rounded)."""
import math
import pandas as pd

ACR = "AKDH"


def designation(ra, dec):
    h = ra / 15.0
    hh = int(h); mm = int((h - hh) * 60); ss = (h - hh - mm / 60) * 3600
    ss = math.floor(ss * 100 + 1e-9) / 100
    sgn = "+" if dec >= 0 else "-"
    a = abs(dec); dd = int(a); dm = int((a - dd) * 60); ds = (a - dd - dm / 60) * 3600
    ds = math.floor(ds * 10 + 1e-9) / 10
    return f"{ACR} J{hh:02d}{mm:02d}{ss:05.2f}{sgn}{dd:02d}{dm:02d}{ds:04.1f}"


def sexa(ra, dec):
    h = ra / 15; hh = int(h); mm = int((h - hh) * 60); ss = (h - hh - mm / 60) * 3600
    a = abs(dec); dd = int(a); dm = int((a - dd) * 60); ds = (a - dd - dm / 60) * 3600
    return f"{hh:02d}:{mm:02d}:{ss:06.3f}", f"{'+' if dec >= 0 else '-'}{dd:02d}:{dm:02d}:{ds:05.2f}"


mh = pd.concat([pd.read_csv("results/bulk_candidates_mh.csv"),
                pd.read_csv("results/bulk_candidates_mh_bulk_north.csv")]).drop_duplicates("oid")
rows = []
for f, scan in (("results/bulk_final_candidates.csv", "bulk (Galactic bulge/plane)"),
                ("results/bulk_north_final_candidates.csv", "northern Milky Way")):
    d = pd.read_csv(f)
    d = d[d.status == "NEW CANDIDATE"].drop(columns=[c for c in ("ra", "dec") if c in d])
    d = d.merge(mh[["oid", "ra", "dec", "T", "P1_sd", "rhat"]], on="oid", how="left")
    d["scan"] = scan
    rows.append(d)
c = pd.concat(rows, ignore_index=True)

first = pd.read_csv("results/discovery_candidates.csv")
first = first[first.oid == 435209100016718].iloc[0]
c = pd.concat([c, pd.DataFrame([dict(
    oid=first.oid, ra=first.ra, dec=first.dec, mag=first.mag, N=first.N, T=first["T"], P1=first.P1,
    p1=first.p1, P1_sd=first.P1_sd, amp=first.amp, log_bf=first.log_bf, rhat=first.rhat,
    gaia_source=4260185826207859712, looks_like="eclipsing (detached)", scan="first discovery scan")])],
    ignore_index=True)

kind = {"eclipsing (detached)": "EA", "eclipsing binary": "E", "contact binary or pulsator": "EW|PUL"}
out = pd.DataFrame({
    "designation": [designation(r, d) for r, d in zip(c.ra, c.dec)],
    "ra_deg": c.ra.round(6), "dec_deg": c.dec.round(6),
    "ra_hms": [sexa(r, d)[0] for r, d in zip(c.ra, c.dec)],
    "dec_dms": [sexa(r, d)[1] for r, d in zip(c.ra, c.dec)],
    "ztf_oid": c.oid.astype("int64"),
    "gaia_dr3_source_id": c.gaia_source.astype("int64"),
    "r_mag": c.mag.round(2),
    "amp_r_mag": c.amp.round(3),
    "period_d": c.P1.round(7),
    "period_sd_d": (c.P1_sd).round(7),
    "posterior_prob": c.p1.round(3),
    "log_bayes_factor": c.log_bf.round(1),
    "rhat": c.rhat.round(3),
    "n_obs": c.N.astype(int),
    "span_d": c["T"].round(0),
    "class": c.looks_like.map(kind),
    "scan": c.scan,
}).sort_values("ra_deg").reset_index(drop=True)
assert out.designation.is_unique and len(out) == 38, len(out)
out.to_csv("catalogue/AKDH_candidates_v1.csv", index=False)
print(out[["designation", "period_d", "r_mag", "class"]].to_string())
print(out["class"].value_counts())
