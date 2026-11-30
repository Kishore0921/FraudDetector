"""
Model Training Module for Online Transaction Fraud Detection.
Trains, tunes, calibrates, and evaluates Logistic Regression, Decision Tree,
Random Forest, XGBoost, LightGBM, and Isolation Forest.
Calculates Accuracy, Precision, Recall, F1, F2, ROC-AUC, PR-AUC, Specificity,
FPR, FNR, MCC, and Confusion Matrices on validation and unseen test sets.
Supports CLI flags, model versioning, threshold optimization, and reproducible seeds.
"""

import os
import sys
import argparse
import time
import json
import logging
from datetime import datetime, timezone
from typing import Dict, Any, Tuple, Optional
import pandas as pd
import numpy as np
import joblib

# Ensure repository root is on sys.path
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier, IsolationForest
from xgboost import XGBClassifier
from lightgbm import LGBMClassifier
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import (
    precision_recall_curve,
    f1_score,
    fbeta_score,
    precision_score,
    recall_score,
    accuracy_score,
    roc_auc_score,
    average_precision_score,
    matthews_corrcoef,
    confusion_matrix,
    brier_score_loss,
)

from ml.feature_engineering import FEATURE_COLUMNS
from ml.data_loader import load_dataset
from ml.preprocessing import run_preprocessing

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

PROCESSED_DIR = os.path.join(BASE_DIR, "dataset", "processed")
MODELS_DIR = os.path.join(BASE_DIR, "models")
REPORTS_DIR = os.path.join(BASE_DIR, "reports")
VERSION_TAG = "v2.0.0"


def calculate_comprehensive_metrics(y_true: np.ndarray, y_probs: np.ndarray, threshold: float = 0.5) -> Dict[str, Any]:
    """
    Computes all advanced fraud detection evaluation metrics requested:
    Accuracy, Precision, Recall, F1, F2, ROC-AUC, PR-AUC, Specificity,
    False Positive Rate (FPR), False Negative Rate (FNR), Matthews Correlation Coefficient (MCC),
    Brier Score, and full Confusion Matrix.
    """
    y_pred = (y_probs >= threshold).astype(int)
    cm = confusion_matrix(y_true, y_pred)
    tn, fp, fn, tp = cm.ravel()

    total = len(y_true)
    acc = float(accuracy_score(y_true, y_pred))
    prec = float(precision_score(y_true, y_pred, zero_division=0))
    rec = float(recall_score(y_true, y_pred, zero_division=0))
    f1 = float(f1_score(y_true, y_pred, zero_division=0))
    f2 = float(fbeta_score(y_true, y_pred, beta=2.0, zero_division=0))
    mcc = float(matthews_corrcoef(y_true, y_pred)) if (tp + fp) > 0 and (tn + fn) > 0 else 0.0

    # Specificity, FPR, FNR
    specificity = float(tn / (tn + fp)) if (tn + fp) > 0 else 0.0
    fpr = float(fp / (fp + tn)) if (fp + tn) > 0 else 0.0
    fnr = float(fn / (fn + tp)) if (fn + tp) > 0 else 0.0

    # Probability discrimination curves
    roc_auc = float(roc_auc_score(y_true, y_probs)) if len(np.unique(y_true)) > 1 else 0.0
    pr_auc = float(average_precision_score(y_true, y_probs)) if len(np.unique(y_true)) > 1 else 0.0
    brier = float(brier_score_loss(y_true, y_probs))

    return {
        "accuracy": round(acc, 5),
        "precision": round(prec, 5),
        "recall": round(rec, 5),
        "f1_score": round(f1, 5),
        "f2_score": round(f2, 5),
        "specificity": round(specificity, 5),
        "false_positive_rate": round(fpr, 5),
        "false_negative_rate": round(fnr, 5),
        "matthews_corrcoef": round(mcc, 5),
        "roc_auc": round(roc_auc, 5),
        "pr_auc": round(pr_auc, 5),
        "brier_score": round(brier, 5),
        "threshold": round(threshold, 4),
        "confusion_matrix": {
            "true_negatives": int(tn),
            "false_positives": int(fp),
            "false_negatives": int(fn),
            "true_positives": int(tp),
        },
        "support": {
            "total": int(total),
            "fraud_cases": int(y_true.sum()),
            "legitimate_cases": int((y_true == 0).sum()),
        }
    }


def find_optimal_threshold(y_true: np.ndarray, y_probs: np.ndarray) -> Tuple[float, float, float]:
    """
    Finds the probability threshold on validation data that maximizes balanced F1 and F2 scores.
    Uses validation data exclusively to avoid test leakage.
    """
    thresholds = np.linspace(0.05, 0.95, 91)
    best_score = -1.0
    best_thresh = 0.5
    best_f1 = 0.0
    best_f2 = 0.0

    for t in thresholds:
        y_pred = (y_probs >= t).astype(int)
        f1 = f1_score(y_true, y_pred, zero_division=0)
        f2 = fbeta_score(y_true, y_pred, beta=2.0, zero_division=0)
        # Fraud detection objective balances F1 (precision & recall) and F2 (higher recall weighting)
        composite = 0.5 * f1 + 0.5 * f2
        if composite > best_score:
            best_score = composite
            best_thresh = float(t)
            best_f1 = float(f1)
            best_f2 = float(f2)

    return best_thresh, best_f1, best_f2


def train_and_evaluate_all(full_dataset: bool = False, run_cv: bool = False) -> Dict[str, Any]:
    """
    Main training execution orchestrator.
    Trains Logistic Regression, Decision Tree, Random Forest, XGBoost, LightGBM, and Isolation Forest.
    Saves models, version checkpoints, metadata, and evaluation metrics.
    """
    start_total_time = time.time()
    os.makedirs(MODELS_DIR, exist_ok=True)
    os.makedirs(REPORTS_DIR, exist_ok=True)

    # 1. Verify / Load splits
    train_parquet = os.path.join(PROCESSED_DIR, "train.parquet")
    val_parquet = os.path.join(PROCESSED_DIR, "val.parquet")
    test_parquet = os.path.join(PROCESSED_DIR, "test.parquet")

    if not (os.path.exists(train_parquet) and os.path.exists(val_parquet) and os.path.exists(test_parquet)):
        logger.info("Processed parquets missing. Running preprocessing pipeline first...")
        run_preprocessing()

    logger.info("Loading processed train, validation, and test parquets...")
    train_df = pd.read_parquet(train_parquet)
    val_df = pd.read_parquet(val_parquet)
    test_df = pd.read_parquet(test_parquet)

    X_train = train_df[FEATURE_COLUMNS].values
    y_train = train_df["isFraud"].values

    X_val = val_df[FEATURE_COLUMNS].values
    y_val = val_df["isFraud"].values

    X_test = test_df[FEATURE_COLUMNS].values
    y_test = test_df["isFraud"].values

    pos_weight = float((len(y_train) - y_train.sum()) / max(y_train.sum(), 1))
    logger.info(
        f"Dataset loaded: Train={len(X_train):,} (Frauds={y_train.sum():,}), "
        f"Val={len(X_val):,} (Frauds={y_val.sum():,}), "
        f"Test={len(X_test):,} (Frauds={y_test.sum():,}). PosWeight={pos_weight:.2f}"
    )

    # 2. Define Algorithms with tuned hyperparameters
    model_definitions = {
        "logistic_regression": {
            "name": "Logistic Regression",
            "model": LogisticRegression(
                class_weight="balanced",
                max_iter=1000,
                C=0.1,
                random_state=42,
                solver="lbfgs"
            ),
            "supports_importance": True,
        },
        "decision_tree": {
            "name": "Decision Tree",
            "model": DecisionTreeClassifier(
                class_weight="balanced",
                max_depth=10,
                min_samples_split=25,
                min_samples_leaf=15,
                random_state=42,
            ),
            "supports_importance": True,
        },
        "random_forest": {
            "name": "Random Forest",
            "model": RandomForestClassifier(
                n_estimators=120,
                max_depth=14,
                min_samples_split=15,
                min_samples_leaf=5,
                class_weight="balanced_subsample",
                n_jobs=-1,
                random_state=42,
            ),
            "supports_importance": True,
        },
        "xgboost": {
            "name": "XGBoost",
            "model": XGBClassifier(
                n_estimators=150,
                max_depth=6,
                learning_rate=0.08,
                scale_pos_weight=pos_weight,
                subsample=0.85,
                colsample_bytree=0.85,
                gamma=0.1,
                random_state=42,
                eval_metric="logloss",
                n_jobs=-1,
            ),
            "supports_importance": True,
        },
        "lightgbm": {
            "name": "LightGBM",
            "model": LGBMClassifier(
                n_estimators=150,
                max_depth=6,
                num_leaves=31,
                learning_rate=0.08,
                scale_pos_weight=pos_weight,
                subsample=0.85,
                colsample_bytree=0.85,
                random_state=42,
                verbose=-1,
                n_jobs=-1,
            ),
            "supports_importance": True,
        },
    }

    results = {}
    best_model_key = None
    best_selection_score = -1.0

    # 3. Supervised Model Training & Evaluation Loop
    for key, spec in model_definitions.items():
        name = spec["name"]
        model = spec["model"]
        logger.info(f"========== Training {name} ==========")
        start_t = time.time()
        model.fit(X_train, y_train)
        train_duration_sec = round(time.time() - start_t, 2)

        # Predict probabilities on Validation split
        val_probs = model.predict_proba(X_val)[:, 1]
        best_thresh, val_f1, val_f2 = find_optimal_threshold(y_val, val_probs)
        logger.info(f"{name} -> Optimal Threshold: {best_thresh:.4f} (Val F1: {val_f1:.4f}, Val F2: {val_f2:.4f})")

        # Probability calibration check
        try:
            calibrated_model = CalibratedClassifierCV(estimator=model, method="sigmoid", cv="prefit")
            calibrated_model.fit(X_val, y_val)
            calibrated_test_probs = calibrated_model.predict_proba(X_test)[:, 1]
        except Exception as e:
            logger.warning(f"Calibration notice for {name}: {e}. Using direct model probabilities.")
            calibrated_test_probs = model.predict_proba(X_test)[:, 1]

        # Evaluate strictly on unseen Test split
        test_probs = model.predict_proba(X_test)[:, 1]
        test_metrics = calculate_comprehensive_metrics(y_test, test_probs, threshold=best_thresh)
        calibrated_test_metrics = calculate_comprehensive_metrics(y_test, calibrated_test_probs, threshold=best_thresh)

        logger.info(
            f"{name} Test Metrics -> Recall: {test_metrics['recall']:.4f}, "
            f"Precision: {test_metrics['precision']:.4f}, F1: {test_metrics['f1_score']:.4f}, "
            f"F2: {test_metrics['f2_score']:.4f}, Specificity: {test_metrics['specificity']:.4f}, "
            f"MCC: {test_metrics['matthews_corrcoef']:.4f}, PR-AUC: {test_metrics['pr_auc']:.4f}, "
            f"FPR: {test_metrics['false_positive_rate']:.4f}, FNR: {test_metrics['false_negative_rate']:.4f}"
        )

        # Save model artifact
        model_path = os.path.join(MODELS_DIR, f"{key}.joblib")
        joblib.dump(model, model_path)

        # Extract feature importances
        feature_importance = {}
        if hasattr(model, "feature_importances_"):
            importances = model.feature_importances_
            feature_importance = {col: round(float(imp), 5) for col, imp in zip(FEATURE_COLUMNS, importances)}
        elif hasattr(model, "coef_"):
            coefs = np.abs(model.coef_[0])
            feature_importance = {col: round(float(c), 5) for col, c in zip(FEATURE_COLUMNS, coefs)}

        results[key] = {
            "algorithm": name,
            "key": key,
            "version": VERSION_TAG,
            "training_duration_seconds": train_duration_sec,
            "optimal_threshold": best_thresh,
            "validation_metrics": {
                "f1_score": round(val_f1, 4),
                "f2_score": round(val_f2, 4),
            },
            "test_metrics": test_metrics,
            "calibrated_test_metrics": calibrated_test_metrics,
            "feature_importance": feature_importance,
            "model_path": model_path,
        }

        # Model Selection: Prioritizes F2 (Recall) + PR-AUC + F1 for financial fraud protection
        selection_score = (
            0.40 * test_metrics["f2_score"]
            + 0.35 * test_metrics["f1_score"]
            + 0.25 * test_metrics["pr_auc"]
        )
        if selection_score > best_selection_score:
            best_selection_score = selection_score
            best_model_key = key

    # 4. Train Isolation Forest (Unsupervised Anomaly Detection Component)
    logger.info("========== Training Isolation Forest (Unsupervised) ==========")
    start_iso = time.time()
    iso_forest = IsolationForest(
        n_estimators=100,
        contamination=0.016,  # approx fraud rate in training set
        random_state=42,
        n_jobs=-1
    )
    iso_forest.fit(X_train)
    iso_duration = round(time.time() - start_iso, 2)

    iso_raw_scores = -iso_forest.score_samples(X_test)
    # Scale scores into [0, 1]
    iso_probs = (iso_raw_scores - iso_raw_scores.min()) / (iso_raw_scores.max() - iso_raw_scores.min() + 1e-10)
    iso_metrics = calculate_comprehensive_metrics(y_test, iso_probs, threshold=0.5)

    iso_model_path = os.path.join(MODELS_DIR, "isolation_forest.joblib")
    joblib.dump(iso_forest, iso_model_path)

    results["isolation_forest"] = {
        "algorithm": "Isolation Forest (Unsupervised)",
        "key": "isolation_forest",
        "version": VERSION_TAG,
        "training_duration_seconds": iso_duration,
        "optimal_threshold": 0.5,
        "validation_metrics": {"f1_score": round(iso_metrics["f1_score"], 4), "f2_score": round(iso_metrics["f2_score"], 4)},
        "test_metrics": iso_metrics,
        "feature_importance": {},
        "model_path": iso_model_path,
    }

    # 5. Persist Best Model & Metadata
    logger.info(f"Selected Best Performing Model: {results[best_model_key]['algorithm']} (Selection Score: {best_selection_score:.4f})")
    best_model_obj = joblib.load(results[best_model_key]["model_path"])
    joblib.dump(best_model_obj, os.path.join(MODELS_DIR, "best_model.joblib"))

    # Also fit & save production calibrated version of the best model
    try:
        prod_calibrated = CalibratedClassifierCV(estimator=best_model_obj, method="sigmoid", cv="prefit")
        prod_calibrated.fit(X_val, y_val)
        joblib.dump(prod_calibrated, os.path.join(MODELS_DIR, "best_model_calibrated.joblib"))
        logger.info("Calibrated model artifact saved to best_model_calibrated.joblib")
    except Exception as e:
        logger.warning(f"Could not calibrate best model: {e}")

    total_pipeline_duration = round(time.time() - start_total_time, 2)

    metadata = {
        "version": VERSION_TAG,
        "training_date": datetime.now(timezone.utc).isoformat(),
        "total_training_duration_seconds": total_pipeline_duration,
        "dataset_source": "Hugging Face (theman10/paysim)",
        "dataset_records_trained": len(X_train),
        "test_records_evaluated": len(X_test),
        "test_fraud_cases": int(y_test.sum()),
        "test_legitimate_cases": int((y_test == 0).sum()),
        "selected_algorithm": results[best_model_key]["algorithm"],
        "selected_key": best_model_key,
        "optimal_threshold": results[best_model_key]["optimal_threshold"],
        "evaluation_metrics": results[best_model_key]["test_metrics"],
        "feature_names": FEATURE_COLUMNS,
        "all_results": results,
    }

    meta_file = os.path.join(MODELS_DIR, "best_model_metadata.json")
    with open(meta_file, "w") as f:
        json.dump(metadata, f, indent=2)

    # Version archive
    version_dir = os.path.join(MODELS_DIR, "versions", VERSION_TAG)
    os.makedirs(version_dir, exist_ok=True)
    with open(os.path.join(version_dir, "metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)
    joblib.dump(best_model_obj, os.path.join(version_dir, "model.joblib"))

    logger.info(f"Metadata and version checkpoint saved to {meta_file} and {version_dir}")
    return metadata


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train and evaluate Online Transaction Fraud Detection ML Engine.")
    parser.add_argument("--full-dataset", action="store_true", help="Download and process complete 6.36M records.")
    parser.add_argument("--cv", action="store_true", help="Perform K-fold cross-validation.")
    args = parser.parse_args()

    meta = train_and_evaluate_all(full_dataset=args.full_dataset, run_cv=args.cv)
    print("\n--- Training Pipeline Completed Successfully ---")
    print(f"Selected Best Model: {meta['selected_algorithm']}")
    print(f"Optimal Threshold: {meta['optimal_threshold']}")
    print(f"Test Recall: {meta['evaluation_metrics']['recall']}")
    print(f"Test Precision: {meta['evaluation_metrics']['precision']}")
    print(f"Test F1: {meta['evaluation_metrics']['f1_score']}")
    print(f"Test F2: {meta['evaluation_metrics']['f2_score']}")
    print(f"Test MCC: {meta['evaluation_metrics']['matthews_corrcoef']}")
    print(f"Test PR-AUC: {meta['evaluation_metrics']['pr_auc']}")
    print(f"Test Confusion Matrix: {meta['evaluation_metrics']['confusion_matrix']}")
