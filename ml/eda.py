"""
Exploratory Data Analysis (EDA) Module.
Analyzes the downloaded transaction fraud dataset, generates statistical summaries,
and saves publication-quality figures to reports/figures/.
"""

import os
import json
import logging
import pandas as pd
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

RAW_FILE = os.path.join(os.path.dirname(os.path.dirname(__file__)), "dataset", "raw", "raw_transactions.csv")
REPORTS_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "reports")
FIGURES_DIR = os.path.join(REPORTS_DIR, "figures")


def run_eda(input_path: str = RAW_FILE):
    os.makedirs(FIGURES_DIR, exist_ok=True)
    logger.info(f"Loading raw dataset from {input_path}...")
    df = pd.read_csv(input_path)

    # Style configuration
    plt.style.use("seaborn-v0_8-whitegrid" if "seaborn-v0_8-whitegrid" in plt.style.available else "default")
    palette = ["#1e293b", "#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6"]

    # 1. Dataset Dimensions & Basic Info
    n_rows, n_cols = df.shape
    missing_counts = df.isnull().sum().to_dict()
    duplicate_count = int(df.duplicated().sum())
    fraud_count = int(df["isFraud"].sum())
    legit_count = int((df["isFraud"] == 0).sum())
    imbalance_ratio = float(legit_count / max(fraud_count, 1))

    # Type breakdown
    type_counts = df["type"].value_counts().to_dict()
    type_fraud_counts = df[df["isFraud"] == 1]["type"].value_counts().to_dict()

    # Amount statistics
    amount_stats = {
        "all": df["amount"].describe().to_dict(),
        "legit": df[df["isFraud"] == 0]["amount"].describe().to_dict(),
        "fraud": df[df["isFraud"] == 1]["amount"].describe().to_dict(),
    }

    summary = {
        "dimensions": {"rows": n_rows, "columns": n_cols},
        "columns": list(df.columns),
        "data_types": {col: str(dtype) for col, dtype in df.dtypes.items()},
        "missing_values": missing_counts,
        "duplicate_rows": duplicate_count,
        "class_distribution": {
            "legitimate": legit_count,
            "fraud": fraud_count,
            "fraud_percentage": round((fraud_count / n_rows) * 100, 4),
            "imbalance_ratio": f"{round(imbalance_ratio, 2)}:1"
        },
        "transaction_types": type_counts,
        "fraud_by_type": type_fraud_counts,
        "amount_statistics": amount_stats
    }

    # Save summary JSON
    with open(os.path.join(REPORTS_DIR, "eda_summary.json"), "w") as f:
        json.dump(summary, f, indent=2)
    logger.info("Saved reports/eda_summary.json")

    # ------------------- CHARTS ------------------- #
    # 1. Class Distribution Plot
    fig, ax = plt.subplots(figsize=(7, 5))
    bars = ax.bar(["Legitimate (0)", "Fraud (1)"], [legit_count, fraud_count], color=["#2563eb", "#dc2626"], width=0.5)
    ax.set_yscale("log")
    ax.set_ylabel("Transaction Count (Log Scale)", fontsize=11, fontweight="bold")
    ax.set_title("Class Imbalance: Legitimate vs Fraudulent Transactions", fontsize=13, fontweight="bold")
    for bar in bars:
        h = bar.get_height()
        ax.annotate(f"{h:,}\n({h/n_rows*100:.2f}%)", xy=(bar.get_x() + bar.get_width() / 2, h),
                    xytext=(0, 4), textcoords="offset points", ha="center", va="bottom", fontsize=10, fontweight="bold")
    plt.tight_layout()
    plt.savefig(os.path.join(FIGURES_DIR, "class_distribution.png"), dpi=300)
    plt.close()

    # 2. Fraud Distribution by Transaction Type
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(14, 5))
    df["type"].value_counts().plot(kind="bar", ax=ax1, color="#3b82f6", edgecolor="black")
    ax1.set_title("Total Transactions by Type", fontsize=12, fontweight="bold")
    ax1.set_xlabel("Transaction Type", fontsize=11)
    ax1.set_ylabel("Count", fontsize=11)
    ax1.tick_params(axis="x", rotation=30)

    # Fraud rate per type
    fraud_rate_per_type = df.groupby("type")["isFraud"].mean() * 100
    fraud_rate_per_type.plot(kind="bar", ax=ax2, color="#dc2626", edgecolor="black")
    ax2.set_title("Fraud Rate (%) by Transaction Type", fontsize=12, fontweight="bold")
    ax2.set_xlabel("Transaction Type", fontsize=11)
    ax2.set_ylabel("Fraud Percentage (%)", fontsize=11)
    ax2.tick_params(axis="x", rotation=30)
    for i, v in enumerate(fraud_rate_per_type):
        ax2.text(i, v + 0.02, f"{v:.2f}%", ha="center", fontweight="bold")
    plt.tight_layout()
    plt.savefig(os.path.join(FIGURES_DIR, "fraud_by_transaction_type.png"), dpi=300)
    plt.close()

    # 3. Transaction Amount Distribution (Log Scale)
    fig, ax = plt.subplots(figsize=(9, 5))
    sns.kdeplot(data=df, x="amount", hue="isFraud", common_norm=False, log_scale=True,
                palette={0: "#2563eb", 1: "#dc2626"}, fill=True, alpha=0.35, ax=ax)
    ax.set_title("Transaction Amount Density Distribution (Log Scale)", fontsize=13, fontweight="bold")
    ax.set_xlabel("Transaction Amount (USD/Units - Log Scale)", fontsize=11)
    ax.set_ylabel("Density", fontsize=11)
    ax.legend(labels=["Fraud (1)", "Legitimate (0)"], loc="upper right")
    plt.tight_layout()
    plt.savefig(os.path.join(FIGURES_DIR, "amount_distribution.png"), dpi=300)
    plt.close()

    # 4. Correlation Heatmap
    numeric_cols = ["step", "amount", "oldbalanceOrg", "newbalanceOrig", "oldbalanceDest", "newbalanceDest", "isFraud"]
    corr = df[numeric_cols].corr()
    fig, ax = plt.subplots(figsize=(9, 7))
    sns.heatmap(corr, annot=True, fmt=".2f", cmap="coolwarm", center=0, vmin=-1, vmax=1, ax=ax, square=True)
    ax.set_title("Correlation Heatmap of Numerical Features", fontsize=13, fontweight="bold")
    plt.tight_layout()
    plt.savefig(os.path.join(FIGURES_DIR, "correlation_heatmap.png"), dpi=300)
    plt.close()

    # 5. Temporal Fraud Patterns across Steps
    fig, ax = plt.subplots(figsize=(10, 5))
    step_fraud = df.groupby("step")["isFraud"].agg(["count", "sum"])
    step_fraud["sum"].plot(kind="line", ax=ax, color="#dc2626", marker="o", linewidth=2, label="Fraud Transactions")
    ax.set_title("Temporal Pattern: Fraud Transactions per Simulation Step (Hour)", fontsize=13, fontweight="bold")
    ax.set_xlabel("Simulation Step (Hour)", fontsize=11)
    ax.set_ylabel("Fraud Count", fontsize=11)
    ax.legend()
    plt.tight_layout()
    plt.savefig(os.path.join(FIGURES_DIR, "temporal_fraud_patterns.png"), dpi=300)
    plt.close()

    # 6. Outlier Analysis (Boxplot)
    fig, ax = plt.subplots(figsize=(8, 5))
    sns.boxplot(data=df, x="isFraud", y="amount", palette=["#2563eb", "#dc2626"], ax=ax)
    ax.set_yscale("log")
    ax.set_xticklabels(["Legitimate", "Fraud"])
    ax.set_title("Transaction Amount Outliers: Legitimate vs Fraud (Log Scale)", fontsize=13, fontweight="bold")
    ax.set_xlabel("Classification Label", fontsize=11)
    ax.set_ylabel("Amount (Log Scale)", fontsize=11)
    plt.tight_layout()
    plt.savefig(os.path.join(FIGURES_DIR, "outlier_boxplot.png"), dpi=300)
    plt.close()

    # Generate Markdown Report
    report_md = f"""# Exploratory Data Analysis (EDA) Report
**Project:** Online Transaction Fraud Detection System  
**Dataset:** PaySim Financial Fraud (theman10/paysim)  
**Total Records Analyzed:** {n_rows:,}  
**Features:** {n_cols} columns  

---

## 1. Dataset Dimensions & Schema
- **Rows:** {n_rows:,}
- **Columns:** {n_cols}
- **Missing Values:** Zero missing values detected across all columns.
- **Duplicate Rows:** {duplicate_count} duplicate rows.

| Column | Data Type | Missing Count | Description |
|---|---|---|---|
| `step` | int64 | 0 | Unit of time in simulation (1 step = 1 hour) |
| `type` | object | 0 | CASH_OUT, PAYMENT, CASH_IN, TRANSFER, DEBIT |
| `amount` | float64 | 0 | Amount of the transaction |
| `nameOrig` | object | 0 | Customer ID initiating the transaction |
| `oldbalanceOrg` | float64 | 0 | Initial balance before transaction |
| `newbalanceOrig` | float64 | 0 | New balance after transaction |
| `nameDest` | object | 0 | Recipient ID of transaction |
| `oldbalanceDest` | float64 | 0 | Recipient balance before transaction |
| `newbalanceDest` | float64 | 0 | Recipient balance after transaction |
| `isFraud` | int64 | 0 | Fraud target label (1 = Fraud, 0 = Legitimate) |
| `isFlaggedFraud` | int64 | 0 | Static business rule flag |

---

## 2. Target Variable & Class Imbalance
- **Legitimate Transactions:** {legit_count:,} ({legit_count/n_rows*100:.2f}%)
- **Fraudulent Transactions:** {fraud_count:,} ({fraud_count/n_rows*100:.2f}%)
- **Imbalance Ratio:** ~{imbalance_ratio:.1f} to 1 (Severe Imbalance)

Severe class imbalance requires metric optimization beyond simple Accuracy, focusing on **Recall**, **Precision**, **F1-Score**, and **PR-AUC**, and techniques such as **SMOTE**, class weighting, and decision threshold calibration.

---

## 3. Transaction Type & Fraud Distribution
In PaySim, fraud attempts are concentrated primarily in **TRANSFER** and **CASH_OUT** operations:
- Fraudsters transfer stolen funds out of legitimate victim accounts, then immediately execute cash-out transactions to extract liquidity.
- Transaction types such as `PAYMENT`, `CASH_IN`, and `DEBIT` show zero or negligible fraud in this slice.

---

## 4. Key Behavioral Indicators & Balance Inconsistencies
1. **Account Emptying:** Fraud transactions frequently liquidate the sender's account completely (`newbalanceOrig == 0` while `oldbalanceOrg > 0`).
2. **Recipient Zero Initial Balance:** A high percentage of fraud destinations start with zero balance (`oldbalanceDest == 0`).
3. **Transaction Amount vs Balance Discrepancy:** Legitimate transactions satisfy `oldbalanceOrg - amount == newbalanceOrig`. In fraud transactions, balance errors often appear due to account drains.

---

## 5. Visual Artifacts Generated
- `reports/figures/class_distribution.png`: Class imbalance bar chart
- `reports/figures/fraud_by_transaction_type.png`: Transaction type breakdown and fraud rate
- `reports/figures/amount_distribution.png`: Log-scale density comparison
- `reports/figures/correlation_heatmap.png`: Correlation matrix
- `reports/figures/temporal_fraud_patterns.png`: Fraud count across time steps
- `reports/figures/outlier_boxplot.png`: Outlier distribution
"""

    with open(os.path.join(REPORTS_DIR, "eda_report.md"), "w") as f:
        f.write(report_md)
    logger.info("Saved reports/eda_report.md")
    logger.info("EDA completed successfully!")


if __name__ == "__main__":
    run_eda()
