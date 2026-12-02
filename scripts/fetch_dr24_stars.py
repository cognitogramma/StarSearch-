"""Pull a few stars' light curves out of one ZTF DR24 bulk file without downloading it.

Usage: python scripts/fetch_dr24_stars.py <path under lc_dr24/ or local file> <out_dir> <oid> [<oid> ...]
Reads the parquet footer over HTTP range requests, then only the row groups whose
objectid range contains a wanted star. Writes <out_dir>/<oid>.npz (t = HMJD, y, e)
with the same cleaning as scripts/bulk_scan.py. Range reads are slow for files written as a single
row group (about 20 min for 1.2 GB); downloading the file first with curl takes about 7 min."""
import io, os, sys, urllib.request
import numpy as np
import pyarrow.parquet as pq

BASE = "https://irsa.ipac.caltech.edu/data/ZTF/lc/lc_dr24/"


class HTTPRange(io.RawIOBase):
    def __init__(self, url):
        self.url, self.pos = url, 0
        with urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=60) as r:
            self.size = int(r.headers["Content-Length"])

    def readable(self): return True
    def seekable(self): return True
    def tell(self): return self.pos

    def seek(self, off, whence=0):
        self.pos = off if whence == 0 else (self.pos + off if whence == 1 else self.size + off)
        return self.pos

    def read(self, n=-1):
        if n is None or n < 0:
            n = self.size - self.pos
        n = min(n, self.size - self.pos)
        if n <= 0:
            return b""
        req = urllib.request.Request(self.url, headers={"Range": f"bytes={self.pos}-{self.pos + n - 1}"})
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, timeout=120) as r:
                    data = r.read()
                break
            except Exception:
                if attempt == 3:
                    raise
        self.pos += len(data)
        return data

    def readinto(self, b):
        d = self.read(len(b)); b[:len(d)] = d; return len(d)


def main():
    rel, out, oids = sys.argv[1], sys.argv[2], {int(x) for x in sys.argv[3:]}
    os.makedirs(out, exist_ok=True)
    pf = pq.ParquetFile(rel if os.path.exists(rel) else HTTPRange(BASE + rel))   # local copy, or over HTTP
    md = pf.metadata
    ci = pf.schema_arrow.get_field_index("objectid")
    groups = []
    for g in range(md.num_row_groups):
        st = md.row_group(g).column(ci).statistics
        if st is None or any(st.min <= o <= st.max for o in oids):
            groups.append(g)
    print(f"{md.num_row_groups} row groups, reading {groups}", flush=True)
    cols = ["objectid", "objra", "objdec", "hmjd", "mag", "magerr", "catflags"]
    import pyarrow.compute as pc
    want = list(oids)
    for batch in pf.iter_batches(batch_size=4000, row_groups=groups, columns=cols):   # streamed: a whole row group may not fit in memory
        batch = batch.filter(pc.is_in(batch.column("objectid"), value_set=__import__("pyarrow").array(want, type=batch.schema.field("objectid").type)))
        if batch.num_rows == 0:
            continue
        d = batch.to_pydict()
        for k, oid in enumerate(d["objectid"]):
            if oid not in oids:
                continue
            ok = np.asarray(d["catflags"][k]) == 0
            t = np.asarray(d["hmjd"][k])[ok]; y = np.asarray(d["mag"][k], float)[ok]; e = np.asarray(d["magerr"][k], float)[ok]
            good = np.isfinite(t) & np.isfinite(y) & np.isfinite(e) & (e > 0)
            t, y, e = t[good], y[good], np.maximum(e[good], 0.005)
            med = np.median(y); mad = 1.4826 * np.median(np.abs(y - med)) + 1e-9
            sel = np.abs(y - med) < max(5 * mad, 3 * (np.percentile(y, 95) - np.percentile(y, 5)))
            np.savez_compressed(f"{out}/{oid}.npz", t=t[sel], y=y[sel], e=e[sel],
                                ra=d["objra"][k], dec=d["objdec"][k])
            print("saved", oid, sel.sum(), flush=True)


if __name__ == "__main__":
    main()
