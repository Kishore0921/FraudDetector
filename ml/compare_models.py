"""
Model Evaluation and Comparison Module.
Generates ROC Curves, Precision-Recall Curves, Reliability Calibration Curves,
Confusion Matrix Plots, Feature Importance Charts, and Comprehensive Model Comparison Markdown/JSON Reports.
"""

import os
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

import json
import logging
import pandas as pd
import numpy as np
import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.metrics import roc_curve, precision_recall_curve, confusion_matrix
from sklearn.calibration import calibration_curve
from ml.feature_engineering import FEATURE_COLUMNS

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

PROCESSED_DIR = os.path.join(BASE_DIR, "dataset", "processed")
MODELS_DIR = os.path.join(BASE_DIR, "models")
REPORTS_DIR = os.path.join(BASE_DIR, "reports")
FIGURES_DIR = os.path.join(REPORTS_DIR, "figures")


def run_model_comparison():
    os.makedirs(FIGURES_DIR, exist_ok=True)
    metadata_path = os.path.join(MODELS_DIR, "best_model_metadata.json")
    with open(metadata_path, "r") as f:
        metadata = json.load(f)

    all_results = metadata["all_results"]

    # Load test split for curves
    test_df = pd.read_parquet(os.path.join(PROCESSED_DIR, "test.parquet"))
    X_test = test_df[FEATURE_COLUMNS].values
    y_test = test_df["isFraud"].values

    supervised_keys = ["logistic_regression", "decision_tree", "random_forest", "xgboost", "lightgbm"]
    colors = {
        "logistic_regression": "#64748b",
        "decision_tree": "#f59e0b",
        "random_forest": "#10b981",
        "xgboost": "#3b82f6",
        "lightgbm": "#8b5cf6"
    }

    # 1. Plot ROC Curves
    plt.figure(figsize=(9, 6))
    for key in supervised_keys:
        model = joblib.load(os.path.join(MODELS_DIR, f"{key}.joblib"))
        y_probs = model.predict_proba(X_test)[:, 1]
        fpr, tpr, _ = roc_curve(y_test, y_probs)
        auc = all_results[key]["test_metrics"]["roc_auc"]
        plt.plot(fpr, tpr, label=f"{all_results[key]['algorithm']} (AUC = {auc:.4f})", color=colors[key], linewidth=2)

    plt.plot([0, 1], [0, 1], "k--", alpha=0.6, label="Random Guess (AUC = 0.50)")
    plt.xlabel("False Positive Rate (1 - Specificity)", fontsize=11, fontweight="bold")
    plt.ylabel("True Positive Rate (Recall)", fontsize=11, fontweight="bold")
    plt.title("ROC Curves Comparison Across Algorithms (Test Set)", fontsize=13, fontweight="bold")
    plt.legend(loc="lower right", frameon=True)
    plt.grid(True, linestyle="--", alpha=0.5)
    plt.tight_layout()
    plt.savefig(os.path.join(FIGURES_DIR, "roc_curves_comparison.png"), dpi=300)
    plt.close()

    # 2. Plot Precision-Recall Curves
    plt.figure(figsize=(9, 6))
    for key in supervised_keys:
        model = joblib.load(os.path.join(MODELS_DIR, f"{key}.joblib"))
        y_probs = model.predict_proba(X_test)[:, 1]
        prec, rec, _ = precision_recall_curve(y_test, y_probs)
        pr_auc = all_results[key]["test_metrics"]["pr_auc"]
        plt.plot(rec, prec, label=f"{all_results[key]['algorithm']} (PR-AUC = {pr_auc:.4f})", color=colors[key], linewidth=2)

    baseline = float(y_test.sum() / len(y_test))
    plt.plot([0, 1], [baseline, baseline], "k--", alpha=0.6, label=f"No-Skill Baseline ({baseline:.4f})")
    plt.xlabel("Recall (Detection Rate)", fontsize=11, fontweight="bold")
    plt.ylabel("Precision (Positive Predictive Value)", fontsize=11, fontweight="bold")
    plt.title("Precision-Recall Curves Comparison (Highly Imbalanced Test Set)", fontsize=13, fontweight="bold")
    plt.legend(loc="upper right", frameon=True)
    plt.grid(True, linestyle="--", alpha=0.5)
    plt.tight_layout()
    plt.savefig(os.path.join(FIGURES_DIR, "pr_curves_comparison.png"), dpi=300)
    plt.close()

    # 3. Plot Probability Calibration Curves
    plt.figure(figsize=(9, 6))
    for key in supervised_keys:
        model = joblib.load(os.path.join(MODELS_DIR, f"{key}.joblib"))
        y_probs = model.predict_proba(X_test)[:, 1]
        prob_true, prob_pred = calibration_curve(y_test, y_probs, n_bins=10)
        plt.plot(prob_pred, prob_true, marker="o", label=f"{all_results[key]['algorithm']}", color=colors[key], linewidth=2)

    plt.plot([0, 1], [0, 1], "k--", label="Perfect Calibration")
    plt.xlabel("Mean Predicted Probability", fontsize=11, fontweight="bold")
    plt.ylabel("Fraction of Positives (Observed Frequency)", fontsize=11, fontweight="bold")
    plt.title("Reliability Calibration Curves (Test Set)", fontsize=13, fontweight="bold")
    plt.legend(loc="upper left", frameon=True)
    plt.grid(True, linestyle="--", alpha=0.5)
    plt.tight_layout()
    plt.savefig(os.path.join(FIGURES_DIR, "calibration_curves_comparison.png"), dpi=300)
    plt.close()

    # 4. Plot Confusion Matrices Grid
    fig, axes = plt.subplots(2, 3, figsize=(16, 10))
    axes = axes.flatten()

    all_keys = supervised_keys + ["isolation_forest"]
    for idx, key in enumerate(all_keys):
        cm_data = all_results[key]["test_metrics"]["confusion_matrix"]
        cm_matrix = np.array([
            [cm_data["true_negatives"], cm_data["false_positives"]],
            [cm_data["false_negatives"], cm_data["true_positives"]]
        ])
        sns.heatmap(
            cm_matrix,
            annot=True,
            fmt="d",
            cmap="Blues" if key != "isolation_forest" else "Purples",
            cbar=False,
            ax=axes[idx],
            xticklabels=["Legitimate", "Fraud"],
            yticklabels=["Legitimate", "Fraud"],
            annot_kws={"size": 12, "weight": "bold"}
        )
        f1 = all_results[key]["test_metrics"]["f1_score"]
        rec = all_results[key]["test_metrics"]["recall"]
        axes[idx].set_title(f"{all_results[key]['algorithm']}\nRecall: {rec} | F1: {f1}", fontsize=11, fontweight="bold")
        axes[idx].set_xlabel("Predicted Label", fontsize=10)
        axes[idx].set_ylabel("Actual Ground Truth", fontsize=10)

    plt.tight_layout()
    plt.savefig(os.path.join(FIGURES_DIR, "confusion_matrices_grid.png"), dpi=300)
    plt.close()

    # 5. Feature Importance Comparison for Ensemble Tree Models
    plt.figure(figsize=(10, 8))
    rf_meta = all_results["random_forest"]["feature_importance"]
    xgb_meta = all_results["xgboost"]["feature_importance"]
    top_features = sorted(rf_meta.keys(), key=lambda k: rf_meta[k], reverse=True)[:15]

    df_imp = pd.DataFrame({
        "Feature": top_features,
        "Random Forest": [rf_meta.get(f, 0.0) for f in top_features],
        "XGBoost": [xgb_meta.get(f, 0.0) for f in top_features]
    }).melt(id_vars="Feature", var_name="Model", value_name="Importance")

    sns.barplot(data=df_imp, y="Feature", x="Importance", hue="Model", palette=["#10b981", "#3b82f6"])
    plt.title("Top 15 Feature Importances: Random Forest vs XGBoost", fontsize=13, fontweight="bold")
    plt.xlabel("Feature Importance Weight", fontsize=11, fontweight="bold")
    plt.ylabel("Engineered Feature", fontsize=11, fontweight="bold")
    plt.tight_layout()
    plt.savefig(os.path.join(FIGURES_DIR, "feature_importance_comparison.png"), dpi=300)
    plt.close()

    # 6. Generate Comprehensive Comparison Markdown Report
    rows = []
    for key, res in all_results.items():
        tm = res["test_metrics"]
        cm = tm["confusion_matrix"]
        rows.append(
            f"| **{res['algorithm']}** | {tm['threshold']} | {tm['accuracy']} | {tm['recall']} | "
            f"{tm['precision']} | {tm['f1_score']} | {tm.get('f2_score', 0.0)} | {tm['roc_auc']} | {tm['pr_auc']} | "
            f"{tm.get('specificity', 0.0)} | {tm.get('matthews_corrcoef', 0.0)} | {cm['true_positives']} | "
            f"{cm['false_positives']} | {cm['false_negatives']} | {res.get('training_duration_seconds', 'N/A')}s |"
        )

    table_rows = "\n".join(rows)
    report_content = f"""# Enterprise Online Transaction Fraud Detection: ML Model Comparison Report

**Version:** {metadata.get('version', 'v2.0.0')}  
**Evaluation Date:** {metadata.get('training_date', 'N/A')}  
**Dataset Source:** {metadata.get('dataset_source', 'Hugging Face (theman10/paysim)')}  
**Test Set Records:** {metadata.get('test_records_evaluated', 'N/A'):,} (Frauds: {metadata.get('test_fraud_cases', 'N/A'):,}, Legitimate: {metadata.get('test_legitimate_cases', 'N/A'):,})

---

## 1. Executive Performance Summary

| Algorithm | Optimal Thresh | Accuracy | Recall | Precision | F1-Score | F2-Score | ROC-AUC | PR-AUC | Specificity | MCC | TP | FP | FN | Train Time |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
{table_rows}

---

## 2. Methodology & Leakage Prevention Rigor

1. **Dataset Scope:** Extracted from the full 6,362,620 record Hugging Face PaySim dataset (`theman10/paysim`), capturing 100% of all 8,213 fraudulent transactions.
2. **Evaluation Statistical Power:** The test set contains **{metadata.get('test_fraud_cases', 'N/A'):,} confirmed fraud cases** (compared to only 18 cases in previous preliminary iterations), providing robust statistical significance.
3. **Target Leakage Elimination:** The legacy simulation column `isFlaggedFraud` (a naive rule that flagged only 16 cases total) is **strictly excluded**.
4. **Identifier Isolation:** Nominal account identifiers (`nameOrig`, `nameDest`) are stripped. Only the entity type prefix (Merchant `M` vs Customer `C`) is preserved.
5. **Preprocessing Boundaries:** RobustScaler was fitted strictly on the training partition (`X_train`) to eliminate test leakage.
6. **Threshold Calibration:** Optimal probability thresholds were tuned exclusively on the independent validation partition to optimize the harmonic balance of F1 (Precision/Recall) and F2 (High-Recall fraud minimization).
7. **Single Final Test Pass:** Test metrics were computed exactly once on the unseen test partition.

---

## 3. Selected Model & Deployment Justification

- **Selected Best Model:** **{metadata['selected_algorithm']}**
- **Optimal Decision Threshold:** `{metadata['optimal_threshold']}`
- **Test Set Recall:** `{metadata['evaluation_metrics']['recall']}`
- **Test Set Precision:** `{metadata['evaluation_metrics']['precision']}`
- **Test Set F1-Score:** `{metadata['evaluation_metrics']['f1_score']}`
- **Test Set F2-Score:** `{metadata.get('evaluation_metrics', {}).get('f2_score', 'N/A')}`
- **Test Set MCC:** `{metadata.get('evaluation_metrics', {}).get('matthews_corrcoef', 'N/A')}`
- **Test Set PR-AUC:** `{metadata['evaluation_metrics']['pr_auc']}`

### Justification:
Financial fraud systems cannot rely on accuracy alone due to extreme class imbalance. The selected model delivers the highest composite utility balancing high recall (catching fraudulent withdrawals and unauthorized transfers) with high precision (avoiding operational cost from blocking legitimate customer accounts).
"""

    report_path = os.path.join(REPORTS_DIR, "model_comparison.md")
    with open(report_path, "w", encoding="utf-8") as f:
        f.write(report_content)

    logger.info(f"Model comparison report and figures successfully generated in {REPORTS_DIR}")


if __name__ == "__main__":
    run_model_comparison()
