"""Compare the 38 AKDH candidates with Gaia DR4 (released 2 Dec 2026). Writes dr4_comparison.csv."""
import pandas as pd, numpy as np
cat = pd.read_csv("../../catalogue/AKDH_candidates_v1.csv")
cone = pd.read_csv("cone.csv").sort_values("sep").groupby("designation").head(1)
eb = pd.read_csv("eb.csv"); st = pd.read_csv("vari_short_timescale.csv"); rot = pd.read_csv("rot.csv")
cls = pd.read_csv("cls.csv")
d = cat.merge(cone[["designation", "source_id", "sep", "phot_g_mean_mag", "phot_variable_flag", "phot_variable_best_class", "phot_variable_score"]], on="designation", how="left")
d = d.merge(eb[["source_id", "frequency", "model_type"]].rename(columns={"frequency": "f_eb"}), on="source_id", how="left")
d = d.merge(st[["source_id", "frequency"]].rename(columns={"frequency": "f_sts"}), on="source_id", how="left")
d = d.merge(rot.rename(columns={"best_rotation_period": "P_rot"}), on="source_id", how="left")
d = d.merge(cls.sort_values("classifier_best_class_prob", ascending=False).groupby("source_id").head(1)[["source_id", "classifier_best_class_name", "classifier_best_class_prob"]], on="source_id", how="left")
def P_gaia(r):
    if pd.notna(r.f_eb): return 1 / r.f_eb, "vari_eclipsing_binary"
    if pd.notna(r.P_rot): return r.P_rot, "vari_rotation_modulation"
    if pd.notna(r.f_sts): return 1 / r.f_sts, "vari_short_timescale"
    return np.nan, ""
d[["P_gaia", "P_gaia_table"]] = d.apply(lambda r: pd.Series(P_gaia(r)), axis=1)
def rel(r):
    if not np.isfinite(r.P_gaia): return ""
    x = r.P_gaia / r.period_d
    for name, v in (("same", 1), ("Gaia = 2x ours", 2), ("Gaia = ours/2", 0.5), ("Gaia = 3x ours", 3)):
        if abs(x - v) < 0.002 * v: return name
    return f"different (ratio {x:.4f})"
d["relation"] = d.apply(rel, axis=1)
d["gaia_published_period"] = d.P_gaia.notna()
cols = ["designation", "period_d", "class", "source_id", "phot_variable_flag", "phot_variable_best_class", "classifier_best_class_name", "P_gaia", "P_gaia_table", "relation"]
d[cols + ["sep", "phot_variable_score", "model_type"]].to_csv("dr4_comparison.csv", index=False)
pd.set_option("display.width", 250)
print(d[cols].to_string())
print(d.phot_variable_flag.value_counts()); print(d.relation.value_counts()); print(d.P_gaia_table.value_counts())
