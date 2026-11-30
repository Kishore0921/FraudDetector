"""
Feature Engineering Module for Online Transaction Fraud Detection.
Transforms raw transaction records into enriched, leak-free predictive feature representations.
Implements domain-specific financial mechanics, temporal cyclic encodings, and balance dynamics.
"""

from typing import Union, List, Dict
import pandas as pd
import numpy as np

TRANSACTION_TYPES = ["CASH_IN", "CASH_OUT", "DEBIT", "PAYMENT", "TRANSFER"]

FEATURE_COLUMNS = [
    "step",
    "hour_of_day",
    "day_of_week",
    "sin_hour",
    "cos_hour",
    "amount",
    "log_amount",
    "is_large_amount",
    "oldbalanceOrg",
    "newbalanceOrig",
    "orig_balance_diff",
    "orig_balance_error",
    "orig_emptied",
    "orig_depletion_ratio",
    "amount_to_oldbalance_orig",
    "oldbalanceDest",
    "newbalanceDest",
    "dest_balance_diff",
    "dest_balance_error",
    "dest_zero_init_balance",
    "amount_to_dest_oldbalance",
    "is_dest_merchant",
    "is_high_risk_type",
    "type_CASH_IN",
    "type_CASH_OUT",
    "type_DEBIT",
    "type_PAYMENT",
    "type_TRANSFER",
]


def extract_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Applies domain-specific financial feature engineering to transaction records.
    Prevents data leakage by ensuring no target information or future states are used.
    Excludes identifier columns (nameOrig, nameDest) except for merchant type prefix.
    Excludes isFlaggedFraud as a target-leaking legacy threshold rule.
    """
    data = df.copy()

    # 1. Temporal decomposition & cyclical transformation
    step_vals = data["step"].astype(int)
    data["hour_of_day"] = step_vals % 24
    data["day_of_week"] = (step_vals // 24) % 7
    data["sin_hour"] = np.sin(2 * np.pi * data["hour_of_day"] / 24.0)
    data["cos_hour"] = np.cos(2 * np.pi * data["hour_of_day"] / 24.0)

    # 2. Amount transformations
    data["amount"] = data["amount"].astype(float)
    data["log_amount"] = np.log1p(np.maximum(0.0, data["amount"]))
    data["is_large_amount"] = (data["amount"] >= 200000.0).astype(int)

    # 3. Origin account balance dynamics
    data["oldbalanceOrg"] = data["oldbalanceOrg"].astype(float)
    data["newbalanceOrig"] = data["newbalanceOrig"].astype(float)
    data["orig_balance_diff"] = data["oldbalanceOrg"] - data["newbalanceOrig"]
    data["orig_balance_error"] = (data["oldbalanceOrg"] - data["amount"]) - data["newbalanceOrig"]
    data["orig_emptied"] = ((data["oldbalanceOrg"] > 0) & (data["newbalanceOrig"] == 0)).astype(int)
    
    # Depletion ratio safely bounded in [0, 1]
    raw_depletion = data["orig_balance_diff"] / (data["oldbalanceOrg"] + 1.0)
    data["orig_depletion_ratio"] = np.clip(raw_depletion, 0.0, 1.0)
    data["amount_to_oldbalance_orig"] = data["amount"] / (data["oldbalanceOrg"] + 1.0)

    # 4. Destination account balance dynamics
    data["oldbalanceDest"] = data["oldbalanceDest"].astype(float)
    data["newbalanceDest"] = data["newbalanceDest"].astype(float)
    data["dest_balance_diff"] = data["newbalanceDest"] - data["oldbalanceDest"]
    data["dest_balance_error"] = (data["oldbalanceDest"] + data["amount"]) - data["newbalanceDest"]
    data["dest_zero_init_balance"] = (data["oldbalanceDest"] == 0).astype(int)
    data["amount_to_dest_oldbalance"] = data["amount"] / (data["oldbalanceDest"] + 1.0)

    # 5. Entity characteristics (leak-free: checks only merchant prefix 'M', discards raw account IDs)
    if "nameDest" in data.columns:
        data["is_dest_merchant"] = data["nameDest"].astype(str).str.startswith("M").astype(int)
    else:
        data["is_dest_merchant"] = 0

    # 6. High risk transaction type indicator (TRANSFER and CASH_OUT account for 100% of historical frauds)
    data["is_high_risk_type"] = data["type"].isin(["TRANSFER", "CASH_OUT"]).astype(int)

    # 7. One-hot encoding for transaction types
    for t in TRANSACTION_TYPES:
        data[f"type_{t}"] = (data["type"] == t).astype(int)

    # Clean numerical anomalies (inf/nan)
    features = data[FEATURE_COLUMNS].copy()
    features = features.replace([np.inf, -np.inf], 0.0).fillna(0.0)

    return features


def transform_single_transaction(txn: Dict[str, Union[float, int, str]]) -> pd.DataFrame:
    """
    Transforms a single transaction input dictionary into model-ready features.
    """
    df = pd.DataFrame([txn])
    return extract_features(df)
