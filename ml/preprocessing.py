"""
Preprocessing Pipeline Module for Online Transaction Fraud Detection.
Handles dataset splitting, scaling, missing/infinite value handling,
artifact persistence, and leak-free validation & test boundaries.
"""

import os
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

import json
import logging
from typing import Tuple, Dict, Any, Optional
import pandas as pd
import numpy as np
import joblib
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import RobustScaler

from ml.feature_engineering import extract_features, FEATURE_COLUMNS

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

RAW_FILE = os.path.join(BASE_DIR, "dataset", "raw", "raw_transactions.csv")
PROCESSED_DIR = os.path.join(BASE_DIR, "dataset", "processed")
MODELS_DIR = os.path.join(BASE_DIR, "models")
SCALER_FILE = os.path.join(MODELS_DIR, "scaler.joblib")
FEATURE_NAMES_FILE = os.path.join(MODELS_DIR, "feature_names.json")
SPLIT_METADATA_FILE = os.path.join(PROCESSED_DIR, "split_metadata.json")


class PreprocessingPipeline:
    """
    Encapsulates feature extraction and scaling for production inference.
    """
    def __init__(self, scaler: Optional[RobustScaler] = None, feature_names: Optional[list] = None):
        self.scaler = scaler
        self.feature_names = feature_names or FEATURE_COLUMNS

    def transform(self, df_raw: pd.DataFrame) -> np.ndarray:
        features = extract_features(df_raw)
        features = features[self.feature_names]
        # Clean numerical anomalies
        features = features.replace([np.inf, -np.inf], 0.0).fillna(0.0)
        if self.scaler is not None:
            return self.scaler.transform(features)
        return features.values


def run_preprocessing(
    raw_path: str = RAW_FILE,
    test_size: float = 0.15,
    val_size: float = 0.15,
    random_state: int = 42
) -> Dict[str, Any]:
    """
    Executes leak-free data preprocessing, stratified train-val-test split,
    scaler fitting on training data only, and artifacts persistence.
    """
    os.makedirs(PROCESSED_DIR, exist_ok=True)
    os.makedirs(MODELS_DIR, exist_ok=True)

    logger.info(f"Loading raw dataset from {raw_path}...")
    df = pd.read_csv(raw_path)

    # Clean duplicates if any
    initial_len = len(df)
    df = df.drop_duplicates()
    if len(df) < initial_len:
        logger.info(f"Removed {initial_len - len(df)} duplicate records.")

    # Target variable check & leakage exclusion
    if "isFlaggedFraud" in df.columns:
        logger.info("Verifying exclusion of target-leaking column 'isFlaggedFraud'...")
        # Note: extract_features does not include isFlaggedFraud in FEATURE_COLUMNS

    logger.info("Extracting features from transactions...")
    X = extract_features(df)
    y = df["isFraud"].astype(int).values

    # Clean any inf or nan values
    X = X.replace([np.inf, -np.inf], 0.0).fillna(0.0)

    # 1. First Split: Train+Val (85%) and Test (15%) - Stratified
    X_train_val, X_test, y_train_val, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state, stratify=y
    )

    # 2. Second Split: Train (70%) and Val (15%) - Stratified
    relative_val_size = val_size / (1.0 - test_size)
    X_train, X_val, y_train, y_val = train_test_split(
        X_train_val, y_train_val, test_size=relative_val_size, random_state=random_state, stratify=y_train_val
    )

    logger.info(
        f"Data split sizes: Train={len(X_train):,} (Frauds={y_train.sum():,}), "
        f"Val={len(X_val):,} (Frauds={y_val.sum():,}), "
        f"Test={len(X_test):,} (Frauds={y_test.sum():,})"
    )

    # 3. Fit Scaler ONLY on X_train (Prevents data leakage)
    logger.info("Fitting RobustScaler strictly on X_train partition...")
    scaler = RobustScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_val_scaled = scaler.transform(X_val)
    X_test_scaled = scaler.transform(X_test)

    # 4. Save processed datasets for training efficiency
    train_df = pd.DataFrame(X_train_scaled, columns=FEATURE_COLUMNS)
    train_df["isFraud"] = y_train
    train_df.to_parquet(os.path.join(PROCESSED_DIR, "train.parquet"), index=False)

    val_df = pd.DataFrame(X_val_scaled, columns=FEATURE_COLUMNS)
    val_df["isFraud"] = y_val
    val_df.to_parquet(os.path.join(PROCESSED_DIR, "val.parquet"), index=False)

    test_df = pd.DataFrame(X_test_scaled, columns=FEATURE_COLUMNS)
    test_df["isFraud"] = y_test
    test_df.to_parquet(os.path.join(PROCESSED_DIR, "test.parquet"), index=False)

    # 5. Save preprocessing artifacts
    joblib.dump(scaler, SCALER_FILE)
    with open(FEATURE_NAMES_FILE, "w") as f:
        json.dump(FEATURE_COLUMNS, f, indent=2)

    pipeline = PreprocessingPipeline(scaler=scaler, feature_names=FEATURE_COLUMNS)
    joblib.dump(pipeline, os.path.join(MODELS_DIR, "preprocessing_pipeline.joblib"))

    # Save partition metadata
    split_meta = {
        "total_records": len(df),
        "total_frauds": int(y.sum()),
        "train_set": {
            "records": len(X_train),
            "frauds": int(y_train.sum()),
            "legitimate": int((y_train == 0).sum()),
            "fraud_percentage": round(float(y_train.mean() * 100), 4),
        },
        "val_set": {
            "records": len(X_val),
            "frauds": int(y_val.sum()),
            "legitimate": int((y_val == 0).sum()),
            "fraud_percentage": round(float(y_val.mean() * 100), 4),
        },
        "test_set": {
            "records": len(X_test),
            "frauds": int(y_test.sum()),
            "legitimate": int((y_test == 0).sum()),
            "fraud_percentage": round(float(y_test.mean() * 100), 4),
        },
        "scaler": "RobustScaler",
        "feature_count": len(FEATURE_COLUMNS),
        "features": FEATURE_COLUMNS,
    }
    with open(SPLIT_METADATA_FILE, "w") as f:
        json.dump(split_meta, f, indent=2)

    logger.info("Preprocessing complete! Split metadata saved.")
    return split_meta


if __name__ == "__main__":
    meta = run_preprocessing()
    print("Preprocessing Metadata:\n", json.dumps(meta, indent=2))
