"""Is each new candidate in Gaia DR4's variability results?

Usage: python scripts/gaia_dr4_check.py
Cone-searches gaiadr4.gaia_source (ESA archive TAP) within 2\" of each candidate, and joins gaiadr4.vari_summary (in_vari_* flags) and, when present, the
classifier result. Writes results/gaia_dr4_check.csv. The archive rate-limits anonymous
users heavily in the first days after the release, so every request retries with backoff."""
import io, json, os, time, urllib.parse, urllib.request
import pandas as pd

TAP = "https://gea.esac.esa.int/tap-server/tap/sync"


def tap(query, upload_csv=None, tries=40):
    boundary = "----starsearch"
    fields = {"REQUEST": "doQuery", "LANG": "ADQL", "FORMAT": "csv", "QUERY": query}
    if upload_csv is not None:
        fields["UPLOAD"] = "cand,param:cand"
    body = b""
    for k, v in fields.items():
        body += f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    if upload_csv is not None:
        vot = to_votable(upload_csv)
        body += (f'--{boundary}\r\nContent-Disposition: form-data; name="cand"; filename="cand.xml"\r\n'
                 f"Content-Type: application/x-votable+xml\r\n\r\n").encode() + vot + b"\r\n"
    body += f"--{boundary}--\r\n".encode()
    for i in range(tries):
        req = urllib.request.Request(TAP, data=body, headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
        try:
            txt = urllib.request.urlopen(req, timeout=300).read().decode()
            if txt.lstrip().startswith("<"):
                raise RuntimeError(txt[-300:])
            return pd.read_csv(io.StringIO(txt))
        except Exception as e:
            msg = str(getattr(e, "read", lambda: b"")() or e)[-200:]
            print(f"try {i + 1}: {msg.strip()[:150]}", flush=True)
            time.sleep(min(30 * (i + 1), 180))
    raise SystemExit("archive did not answer")


def to_votable(df):
    from astropy.table import Table
    from astropy.io.votable import from_table
    buf = io.BytesIO(); from_table(Table.from_pandas(df)).to_xml(buf); return buf.getvalue()


def main():
    k = pd.read_csv("results/known_check_wide.csv", dtype={"oid": "int64"})
    cat = pd.read_csv("results/catalogue/catalogue.csv", dtype={"oid": "int64"})[["oid", "ra", "dec", "type", "period", "confidence"]]
    extra = pd.DataFrame([dict(oid=435209100016718, ra=280.891481, dec=-1.135863, type="EA", period=2.41561, confidence="firm")])
    cand = pd.concat([cat, extra[~extra.oid.isin(cat.oid)]], ignore_index=True)
    cand = cand[cand.oid.isin(k.oid)]
    tabs = tap("SELECT table_name FROM tap_schema.tables WHERE table_name LIKE 'gaiadr4.vari%'")
    names = set(tabs.table_name)
    print(sorted(names))
    cache = "results/gaia_dr4_match.csv"
    if os.path.exists(cache):
        m = pd.read_csv(cache, dtype={"oid": "int64", "source_id": "int64"})
    else:
        parts = []                     # one cone per star: a joined upload times out on the busy archive
        for r in cand.itertuples():
            g = tap(f"""SELECT source_id, phot_g_mean_mag, phot_variable_flag,
                        DISTANCE(POINT({r.ra}, {r.dec}), POINT(ra, dec)) * 3600 AS sep_arcsec
                        FROM gaiadr4.gaia_source WHERE 1 = CONTAINS(POINT(ra, dec), CIRCLE({r.ra}, {r.dec}, {2.0 / 3600}))""")
            g["oid"] = r.oid; parts.append(g)
            print(r.oid, len(g), flush=True)
        m = pd.concat(parts, ignore_index=True).sort_values("sep_arcsec").drop_duplicates("oid")
        m.to_csv(cache, index=False)
    print(m.phot_variable_flag.value_counts(dropna=False).to_string(), flush=True)
    out = cand.merge(m, on="oid", how="left")
    # variability results only exist for sources Gaia flagged VARIABLE; look each one up on its own
    flagged = out[out.phot_variable_flag.astype(str).str.upper() == "VARIABLE"]
    rows = []
    for r in flagged.itertuples():
        sid = int(r.source_id)
        cl = tap(f"SELECT * FROM gaiadr4.vari_classifier_result WHERE source_id = {sid}")
        eb = tap(f"SELECT * FROM gaiadr4.vari_eclipsing_binary WHERE source_id = {sid}")
        row = dict(source_id=sid)
        if len(cl):
            for c in cl.columns:
                if "class" in c and c != "source_id":
                    row[f"dr4_{c}"] = cl.iloc[0][c]
        if len(eb):
            for c in ("frequency", "global_ranking", "model_type"):
                if c in eb.columns:
                    row[f"dr4_eb_{c}"] = eb.iloc[0][c]
            if "frequency" in eb.columns and eb.iloc[0]["frequency"]:
                row["dr4_eb_period"] = 1.0 / float(eb.iloc[0]["frequency"])
        rows.append(row); print(sid, row, flush=True)
    if rows:
        out = out.merge(pd.DataFrame(rows), on="source_id", how="left")
    out.to_csv("results/gaia_dr4_check.csv", index=False)
    print(out.to_string())


if __name__ == "__main__":
    main()
