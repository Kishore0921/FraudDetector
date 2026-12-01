"""
Dataset Analytics Service for PaySim Ground-Truth Telemetry.
Computes and caches exact dataset-level statistics, type breakdowns,
temporal fraud trends, and amount distributions via chunked streaming,
avoiding full-dataset memory loads on API requests.
"""

import os
import json
import logging
from typing import Dict, Any, Optional
import pandas as pd
import numpy as np

logger = logging.getLogger(__name__)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
PROCESSED_DIR = os.path.join(BASE_DIR, "dataset", "processed")
RAW_DIR = os.path.join(BASE_DIR, "dataset", "raw")
CACHE_FILE = os.path.join(PROCESSED_DIR, "dataset_analytics_cache.json")
RAW_SAMPLE_FILE = os.path.join(RAW_DIR, "raw_transactions.csv")
RAW_META_FILE = os.path.join(RAW_DIR, "dataset_metadata.json")
SPLIT_META_FILE = os.path.join(PROCESSED_DIR, "split_metadata.json")

HF_CACHE_CANDIDATE = os.path.join(
    os.path.expanduser("~"),
    ".cache",
    "huggingface",
    "hub",
    "datasets--theman10--paysim",
    "snapshots",
)

_in_memory_cache: Optional[Dict[str, Any]] = None


def _find_full_paysim_csv() -> Optional[str]:
    """Locates cached full PaySim CSV from Hugging Face Hub if present on disk."""
    if os.path.exists(HF_CACHE_CANDIDATE):
        for root, _, files in os.walk(HF_CACHE_CANDIDATE):
            if "paysim.csv" in files:
                return os.path.join(root, "paysim.csv")
    return None


def compute_dataset_analytics(force_recompute: bool = False) -> Dict[str, Any]:
    """
    Computes comprehensive ground-truth analytics from the PaySim dataset using
    memory-safe chunked aggregation and saves a JSON cache for instant API serving.
    """
    global _in_memory_cache

    if not force_recompute and _in_memory_cache is not None:
        return _in_memory_cache

    if not force_recompute and os.path.exists(CACHE_FILE):
        try:
            with open(CACHE_FILE, "r", encoding="utf-8") as f:
                _in_memory_cache = json.load(f)
                return _in_memory_cache
        except Exception as e:
            logger.warning(f"Failed to read analytics cache, recomputing: {e}")

    full_csv = _find_full_paysim_csv()
    source_csv = full_csv if full_csv else RAW_SAMPLE_FILE
    is_full_dataset = bool(full_csv)

    if not os.path.exists(source_csv):
        raise FileNotFoundError(
            f"No PaySim dataset CSV found at '{source_csv}'. Run 'python ml/data_loader.py' first."
        )

    logger.info(f"Computing PaySim dataset analytics via chunked scan on '{source_csv}' (full={is_full_dataset})...")

    total_rows = 0
    fraud_rows = 0
    total_amount = 0.0
    fraud_amount = 0.0
    legit_amount = 0.0

    type_agg: Dict[str, Dict[str, Any]] = {}
    day_agg: Dict[int, Dict[str, Any]] = {}
    hour_agg: Dict[int, Dict[str, Any]] = {h: {"hour": h, "total": 0, "fraud_count": 0} for h in range(24)}

    amount_bins = [
        ("< $1K", 0.0, 1000.0),
        ("$1K - $10K", 1000.0, 10000.0),
        ("$10K - $50K", 10000.0, 50000.0),
        ("$50K - $200K", 50000.0, 200000.0),
        ("$200K - $1M", 200000.0, 1000000.0),
        ("> $1M", 1000000.0, float("inf")),
    ]
    bin_agg = {
        label: {"bracket": label, "legitimate_count": 0, "fraud_count": 0, "total_count": 0}
        for label, _, _ in amount_bins
    }

    chunk_size = 500000
    usecols = ["step", "type", "amount", "isFraud"]

    for chunk in pd.read_csv(source_csv, chunksize=chunk_size, usecols=usecols):
        n = len(chunk)
        total_rows += n
        f_mask = chunk["isFraud"] == 1
        f_cnt = int(f_mask.sum())
        fraud_rows += f_cnt

        c_total_amt = float(chunk["amount"].sum())
        c_fraud_amt = float(chunk.loc[f_mask, "amount"].sum())
        total_amount += c_total_amt
        fraud_amount += c_fraud_amt
        legit_amount += (c_total_amt - c_fraud_amt)

        # Type aggregation
        for t_name, grp in chunk.groupby("type"):
            t_str = str(t_name)
            if t_str not in type_agg:
                type_agg[t_str] = {"type": t_str, "count": 0, "fraud_count": 0, "total_amount": 0.0, "fraud_amount": 0.0}
            g_f = grp["isFraud"] == 1
            type_agg[t_str]["count"] += len(grp)
            type_agg[t_str]["fraud_count"] += int(g_f.sum())
            type_agg[t_str]["total_amount"] += float(grp["amount"].sum())
            type_agg[t_str]["fraud_amount"] += float(grp.loc[g_f, "amount"].sum())

        # Simulation Day aggregation (step // 24 + 1 -> Day 1..31)
        chunk_days = (chunk["step"].astype(int) - 1) // 24 + 1
        chunk_day_df = pd.DataFrame({"day": chunk_days, "isFraud": chunk["isFraud"].values})
        for d_val, grp in chunk_day_df.groupby("day"):
            d_int = int(d_val)
            if d_int not in day_agg:
                day_agg[d_int] = {"day": d_int, "label": f"Day {d_int}", "total": 0, "fraud_count": 0}
            day_agg[d_int]["total"] += len(grp)
            day_agg[d_int]["fraud_count"] += int(grp["isFraud"].sum())

        # Hour-of-day aggregation (0..23)
        chunk_hours = chunk["step"].astype(int) % 24
        chunk_hour_df = pd.DataFrame({"hour": chunk_hours, "isFraud": chunk["isFraud"].values})
        for h_val, grp in chunk_hour_df.groupby("hour"):
            h_int = int(h_val)
            hour_agg[h_int]["total"] += len(grp)
            hour_agg[h_int]["fraud_count"] += int(grp["isFraud"].sum())

        # Amount bracket distribution
        amts = chunk["amount"].values
        frauds = chunk["isFraud"].values == 1
        for label, low, high in amount_bins:
            in_bin = (amts >= low) & (amts < high)
            b_total = int(in_bin.sum())
            b_fraud = int((in_bin & frauds).sum())
            bin_agg[label]["total_count"] += b_total
            bin_agg[label]["fraud_count"] += b_fraud
            bin_agg[label]["legitimate_count"] += (b_total - b_fraud)

    legit_rows = total_rows - fraud_rows
    fraud_pct = round((fraud_rows / total_rows) * 100, 4) if total_rows > 0 else 0.0
    imbalance_val = round(legit_rows / max(fraud_rows, 1), 1)

    type_distribution = []
    for t_data in sorted(type_agg.values(), key=lambda x: x["count"], reverse=True):
        cnt = t_data["count"]
        f_cnt = t_data["fraud_count"]
        type_distribution.append({
            "type": t_data["type"],
            "count": cnt,
            "legitimate_count": cnt - f_cnt,
            "fraud_count": f_cnt,
            "fraud_rate": round((f_cnt / cnt) * 100, 4) if cnt > 0 else 0.0,
            "share_percentage": round((cnt / total_rows) * 100, 2) if total_rows > 0 else 0.0,
            "total_amount": round(t_data["total_amount"], 2),
            "fraud_amount": round(t_data["fraud_amount"], 2),
        })

    temporal_days = []
    for d_int in sorted(day_agg.keys()):
        d = day_agg[d_int]
        t_cnt = d["total"]
        f_cnt = d["fraud_count"]
        temporal_days.append({
            "day": d_int,
            "timestamp_or_step": d["label"],
            "total": t_cnt,
            "fraud_count": f_cnt,
            "fraud_rate": round((f_cnt / t_cnt) * 100, 4) if t_cnt > 0 else 0.0,
        })

    hourly_patterns = []
    for h_int in range(24):
        h = hour_agg[h_int]
        t_cnt = h["total"]
        f_cnt = h["fraud_count"]
        hourly_patterns.append({
            "hour": h_int,
            "label": f"{h_int:02d}:00",
            "total": t_cnt,
            "fraud_count": f_cnt,
            "fraud_rate": round((f_cnt / t_cnt) * 100, 4) if t_cnt > 0 else 0.0,
        })

    amount_distribution = []
    for label, _, _ in amount_bins:
        b = bin_agg[label]
        t_cnt = b["total_count"]
        f_cnt = b["fraud_count"]
        amount_distribution.append({
            "bracket": label,
            "total_count": t_cnt,
            "legitimate_count": b["legitimate_count"],
            "fraud_count": f_cnt,
            "fraud_rate": round((f_cnt / t_cnt) * 100, 4) if t_cnt > 0 else 0.0,
        })

    # Load supplementary metadata
    raw_meta = {}
    if os.path.exists(RAW_META_FILE):
        with open(RAW_META_FILE, "r", encoding="utf-8") as f:
            raw_meta = json.load(f)

    split_meta = {}
    if os.path.exists(SPLIT_META_FILE):
        with open(SPLIT_META_FILE, "r", encoding="utf-8") as f:
            split_meta = json.load(f)

    result = {
        "source_scope": "Full PaySim Dataset (Hugging Face)" if is_full_dataset else "Active PaySim Dataset Sample",
        "dataset_id": raw_meta.get("dataset_id", "theman10/paysim"),
        "license": raw_meta.get("license", "CC BY-SA 4.0"),
        "citation": raw_meta.get("citation", "Lopez-Rojas et al. (2016). PaySim Financial Simulator."),
        "is_full_dataset": is_full_dataset,
        "summary": {
            "total_transactions": total_rows,
            "fraudulent_transactions": fraud_rows,
            "legitimate_transactions": legit_rows,
            "fraud_percentage": fraud_pct,
            "class_imbalance_ratio": f"{imbalance_val}:1",
            "total_volume_amount": round(total_amount, 2),
            "fraud_volume_amount": round(fraud_amount, 2),
            "legitimate_volume_amount": round(legit_amount, 2),
            "average_transaction_amount": round(total_amount / max(total_rows, 1), 2),
            "average_fraud_amount": round(fraud_amount / max(fraud_rows, 1), 2),
        },
        "training_splits": {
            "active_dataset_records": split_meta.get("total_records", raw_meta.get("active_dataset_records", 508213)),
            "train_records": split_meta.get("train_set", {}).get("records", 355749),
            "train_frauds": split_meta.get("train_set", {}).get("frauds", 5749),
            "val_records": split_meta.get("val_set", {}).get("records", 76232),
            "val_frauds": split_meta.get("val_set", {}).get("frauds", 1232),
            "test_records": split_meta.get("test_set", {}).get("records", 76232),
            "test_frauds": split_meta.get("test_set", {}).get("frauds", 1232),
        },
        "type_distribution": type_distribution,
        "temporal_trends": temporal_days,
        "hourly_patterns": hourly_patterns,
        "amount_distribution": amount_distribution,
    }

    os.makedirs(PROCESSED_DIR, exist_ok=True)
    with open(CACHE_FILE, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2)

    _in_memory_cache = result
    logger.info(f"Dataset analytics cache saved to '{CACHE_FILE}'.")
    return result
