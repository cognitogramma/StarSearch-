"""Wide-radius check of every final candidate against specific variable-star catalogues on
VizieR (Harvard mirror), with radii matched to each survey's positional accuracy.
Writes results/known_check_wide.csv (one row per candidate, one column per catalogue)."""
import time, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
import pandas as pd

CATS = {  # name: (VizieR table, radius arcsec)
    "VSX": ("B/vsx/vsx", 10), "Gaia DR3 variables": ("I/358/vclassre", 3), "Gaia DR2 large-amplitude": ("J/A+A/648/A44", 3),
    "ZTF periodic (Chen+20)": ("J/ApJS/249/18/table2", 3), "ZTF suspected (Chen+20)": ("J/ApJS/249/18/table3", 3),
    "ATLAS variables": ("J/AJ/156/241/table4", 5), "WISE variables (Chen+18)": ("J/ApJS/237/28", 10),
    "Catalina periodic (Drake+14)": ("J/ApJS/213/9", 5), "TESS eclipsing binaries (Prsa+22)": ("J/ApJS/258/16", 21),
}


def hit(src, rad, ra, dec):
    q = urllib.parse.urlencode({"-source": src, "-c": f"{ra} {dec}", "-c.rs": str(rad), "-out.add": "_r", "-sort": "_r", "-out.max": "1"})
    for attempt in range(3):
        try:
            t = urllib.request.urlopen("https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?" + q, timeout=150).read().decode()
            L = [l.split("\t") for l in t.splitlines() if l and not l.startswith("#")]
            return "" if len(L) <= 3 else f"{float(dict(zip(L[0], L[3])).get('_r', 'nan')):.1f}\""
        except Exception:
            time.sleep(5 * (attempt + 1))
    return "error"


rows = []
n = pd.read_csv("results/bulk_north_final_candidates.csv"); n = n[n.status == "NEW CANDIDATE"]
rows += [("north", r.oid, r.ra, r.dec) for r in n.itertuples()]
b = pd.read_csv("results/bulk_final_candidates.csv"); b = b[b.status == "NEW CANDIDATE"]
pos = pd.read_csv("results/bulk_shortlist_final.csv").set_index("oid")
rows += [("bulk", r.oid, pos.loc[r.oid, "ra"], pos.loc[r.oid, "dec"]) for r in b.itertuples()]
rows += [("first", 435209100016718, 280.891481, -1.135863)]


def one(row):
    run, oid, ra, dec = row
    out = {"run": run, "oid": oid}
    for name, (src, rad) in CATS.items():
        out[name] = hit(src, rad, ra, dec)
    return out


with ThreadPoolExecutor(3) as ex:
    res = pd.DataFrame(list(ex.map(one, rows)))
res.to_csv("results/known_check_wide.csv", index=False)
cols = list(CATS)
res["any_match"] = (res[cols].apply(lambda s: s.str.len() > 0) & (res[cols] != "error")).any(axis=1)
print(len(res), "checked;", int(res.any_match.sum()), "with a match;", int((res[cols] == "error").any(axis=1).sum()), "with errors")
print(res[res.any_match | (res[cols] == "error").any(axis=1)].to_string(index=False))
