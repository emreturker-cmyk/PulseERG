"""Compare recorded controller behavior; no counterfactual ride simulation.

Run from any directory: python analysis/compare_rides.py
Metrics use recorded elapsed seconds as weights (zero-order hold).
"""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def number(row, key):
    value = row.get(key)
    return float(value) if value not in (None, "") else None


def metrics(rows):
    if not rows:
        return None
    duration = sum(row["weight"] for row in rows)
    errors = [(number(r, "heart_rate") - number(r, "target_hr_bpm"), r["weight"]) for r in rows]
    return {
        "seconds": round(duration, 1),
        "mae_bpm": round(sum(abs(e) * w for e, w in errors) / duration, 2),
        "bias_bpm": round(sum(e * w for e, w in errors) / duration, 2),
        "below_target_bpm_s": round(sum(max(0, -e) * w for e, w in errors), 2),
        "above_target_bpm_s": round(sum(max(0, e) * w for e, w in errors), 2),
        "within_2_pct": round(100 * sum(w for e, w in errors if abs(e) <= 2) / duration, 1),
        "within_3_pct": round(100 * sum(w for e, w in errors if abs(e) <= 3) / duration, 1),
        "min_hr": min(number(r, "heart_rate") for r in rows),
        "max_hr": max(number(r, "heart_rate") for r in rows),
        "mean_target_w": round(sum(number(r, "target_power_w") * r["weight"] for r in rows) / duration, 1),
    }


def settling(rows, band=2, hold=30):
    """First observed band entry followed by >=hold elapsed seconds in band.

    Reject a missing observation gap >2.5s. Later exits remain possible.
    """
    start = previous = None
    for row in rows:
        t = number(row, "seconds")
        if previous is not None and t - previous > 2.5:
            start = None
        if abs(number(row, "heart_rate") - number(row, "target_hr_bpm")) <= band:
            if start is None:
                start = t
            if t - start >= hold:
                return round(start - number(rows[0], "seconds"), 1)
        else:
            start = None
        previous = t
    return None


def analyze(path):
    with path.open(newline="", encoding="utf-8-sig") as stream:
        rows = list(csv.DictReader(stream))
    for i, row in enumerate(rows):
        row["weight"] = number(rows[i + 1], "seconds") - number(row, "seconds") if i + 1 < len(rows) else 1
        if row["weight"] <= 0:
            raise ValueError(f"Non-increasing timestamps: {path}:{i + 2}")
    segments = []
    for row in rows:
        key = tuple(row[k] for k in ("mode", "target_hr_bpm", "stand_active", "algorithm"))
        if not segments or key != segments[-1]["key"]:
            segments.append({"key": key, "rows": []})
        segments[-1]["rows"].append(row)
    returns, changes, stable = [], [], []
    for i, segment in enumerate(segments):
        mode, target, stand, algo = segment["key"]
        if mode != "auto" or stand != "0":
            continue
        z = segment["rows"]
        t = number(z[0], "seconds")
        stable.extend(r for r in z if target == "140" and number(r, "seconds") >= t + 180)
        prev = segments[i - 1] if i else None
        event = {
            "time_s": t, "target_bpm": float(target),
            "available_s": sum(r["weight"] for r in z),
            "start_hr": number(z[0], "heart_rate"),
            "start_integrator_w": number(z[0], "pi_integrator_w"),
            "settle_2_for_30_s": settling(z),
            "first_180": metrics([r for r in z if number(r, "seconds") < t + 180]),
            "first_90": metrics([r for r in z if number(r, "seconds") < t + 90]),
            "first_240": metrics([r for r in z if number(r, "seconds") < t + 240]),
            "late_90_240": metrics([r for r in z if t + 90 <= number(r, "seconds") < t + 240]),
            "samples": {},
        }
        for offset in (0, 20, 60, 90, 120, 180, 240):
            sample = min(z, key=lambda r: abs(number(r, "seconds") - t - offset))
            if abs(number(sample, "seconds") - t - offset) <= 1:
                event["samples"][offset] = {k: number(sample, k) for k in ("heart_rate", "target_power_w", "pi_integrator_w", "pi_reference_bpm", "pi_compensation_bpm", "pi_error_bpm")}
        if prev and prev["key"][2] == "1":
            event["stand_duration_s"] = sum(r["weight"] for r in prev["rows"])
            event["pre_stand"] = metrics(segments[i - 2]["rows"][-60:]) if i >= 2 else None
            returns.append(event)
        elif prev and prev["key"][0] == "auto" and prev["key"][1] != target:
            event["old_target_bpm"] = float(prev["key"][1])
            changes.append(event)
    auto = [r for r in rows if r["mode"] == "auto" and r["stand_active"] == "0"]
    initial140 = next(s["rows"] for s in segments if s["key"][:3] == ("auto", "140", "0"))
    initial_t = number(initial140[0], "seconds")
    return {
        "file": path.name,
        "algorithm": sorted({r["algorithm"] for r in auto}),
        "settings": {k: sorted({r[k] for r in auto}) for k in ("pi_gain_w_bpm", "pi_ti_s", "min_power_w", "max_power_w", "safety_hr_bpm")},
        "v3_settings": {k: sorted({r.get(k, "") for r in auto}) for k in (
            "pi_revision", "pi_model_gain_bpm_w", "pi_model_delay_s", "pi_model_tau_s",
            "pi_recovery_hold_s", "pi_recovery_timeout_s", "pi_recovery_slow_rate",
            "pi_recovery_band_bpm", "pi_recovery_trend_limit_bpm_s", "pi_recovery_stable_s",
            "pi_recovery_floor_s")},
        "end_s": number(rows[-1], "seconds"),
        "max_hr_signal_age_s": max(number(r, "hr_signal_age_s") for r in rows),
        "max_measured_hr": max(number(r, "heart_rate") for r in rows),
        "all_auto_seated": metrics(auto),
        "stable_140_after_180_s": metrics(stable),
        "initial_140_common_180_700_s": metrics([r for r in initial140 if initial_t + 180 <= number(r, "seconds") < initial_t + 700]),
        "returns": returns,
        "target_changes": changes,
    }


if __name__ == "__main__":
    result = [analyze(p) for p in sorted((ROOT / "rides").glob("*.csv"))]
    destination = ROOT / "analysis" / "ride-comparison.json"
    destination.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for ride in result:
        print(ride["file"], ride["algorithm"])
        for key in ("all_auto_seated", "stable_140_after_180_s", "initial_140_common_180_700_s"):
            print(key, ride[key])
        for event in ride["returns"]:
            print("return", event["time_s"], "available", event["available_s"], "settle", event["settle_2_for_30_s"], "late", event["late_90_240"])
        for event in ride["target_changes"]:
            print("target", event["time_s"], event["old_target_bpm"], event["target_bpm"], "settle", event["settle_2_for_30_s"], "first180", event["first_180"])
    print("Saved", destination)
