# 🛡️ Online Transaction Fraud Detection System (v2.0.0)

An enterprise-grade, end-to-end Machine Learning research engine and Full-Stack financial intelligence platform for real-time transaction fraud detection, calibrated risk scoring, multi-model consensus, and explainable AI.

---

## 📑 Table of Contents
1. [Project Overview & Major v2.0 Upgrades](#1-project-overview--major-v20-upgrades)
2. [Hugging Face Datasets & Authentication](#2-hugging-face-datasets--authentication)
3. [Exploratory Data Analysis & Leakage Prevention](#3-exploratory-data-analysis--leakage-prevention)
4. [Domain Feature Engineering Pipeline](#4-domain-feature-engineering-pipeline)
5. [Algorithms, Tuning & Threshold Calibration](#5-algorithms-tuning--threshold-calibration)
6. [Empirical Benchmark Results (Test Set Evaluation)](#6-empirical-benchmark-results-test-set-evaluation)
7. [SHAP Explainability & Risk Scoring Engine](#7-shap-explainability--risk-scoring-engine)
8. [Multi-Model Consensus & Disagreement Detection](#8-multi-model-consensus--disagreement-detection)
9. [ML Model Laboratory & Operational Dashboard](#9-ml-model-laboratory--operational-dashboard)
10. [Backend Architecture & REST API Reference](#10-backend-architecture--rest-api-reference)
11. [Installation, CLI Commands & Setup Guide](#11-installation-cli-commands--setup-guide)
12. [Verification Tests & Production Safeguards](#12-verification-tests--production-safeguards)
13. [Limitations & Roadmap](#13-limitations--roadmap)

---

## 1. Project Overview & Major v2.0 Upgrades

The **Online Transaction Fraud Detection System** evaluates financial transactions in real-time, detecting unauthorized transfers, account takeover drains, and mule operations while rigorously controlling operational false alarms.

### Key Upgrades in v2.0.0:
- **Full Hugging Face Dataset Integration:** Scaled from an initial small sample to extracting **100% of all 8,213 verified fraud cases** across the full 6,362,620 record PaySim dataset (`theman10/paysim`, 470 MB).
- **Solved Statistical Power Deficit:** The evaluation test set now contains **1,232 confirmed fraud cases** (compared to only 18 cases in previous preliminary iterations), providing robust statistical validity.
- **Strict Leakage Prevention:** Verified and eliminated `isFlaggedFraud` (a legacy simulation rule flagging only 16 cases) and stripped high-cardinality nominal account IDs (`nameOrig`, `nameDest`), retaining only leak-free entity type indicators (`is_dest_merchant`).
- **Comprehensive Evaluation Metrics:** Added F2-Score (high-recall weighting), Matthews Correlation Coefficient (MCC), Specificity, False Positive Rate (FPR), False Negative Rate (FNR), Brier Score, and full Confusion Matrices.
- **Multi-Model Consensus:** Live evaluation across all 6 algorithms simultaneously (`/api/v1/ml/compare-predict`) to audit and flag algorithm disagreements.
- **Dedicated ML Model Laboratory Page:** Interactive console displaying training durations, hyperparameter benchmarks, threshold curves, confusion matrices, feature importances, version checkpoints, and admin retraining controls.

---

## 2. Hugging Face Datasets & Authentication

All datasets originate exclusively from **Hugging Face Datasets**:

### Primary Dataset: `theman10/paysim`
- **Source:** [theman10/paysim on Hugging Face](https://huggingface.co/datasets/theman10/paysim)
- **Raw File:** `paysim.csv` (493,534,783 bytes / ~470.67 MB)
- **Total Records:** 6,362,620
- **Total Fraud Cases:** 8,213 (0.1291% prevalence, 1 in 775 transactions)
- **License:** Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0)
- **Citation:** Lopez-Rojas, E. A., Elmir, A., & Axelsson, S. (2016). *PaySim: A financial mobile money simulator for fraud detection.*

### Dataset Compatibility Audit (`David-Egea/Creditcard-fraud-detection`)
An empirical compatibility analysis was conducted against the European Credit Card dataset (`David-Egea/Creditcard-fraud-detection`, 284,807 rows, 492 frauds):
- **Verdict:** Incompatible for direct concatenation. PaySim features represent explicit account balance mechanics (`oldbalanceOrg`, `newbalanceOrig`), while Credit Card data contains 28 anonymized PCA principal components (`V1`–`V28`). Per project guidelines, incompatible datasets are not mixed to prevent artificial feature distortion. A detailed audit is documented in `reports/dataset_comparison_report.md`.

### Hugging Face Authentication:
Supports optional user access tokens via environment variable:
```bash
HF_TOKEN=hf_your_personal_token_here
```
Public datasets function automatically without authentication. Tokens are never logged, printed, or committed.

---

## 3. Exploratory Data Analysis & Leakage Prevention

1. **Transaction Types:** Fraud occurs exclusively in `TRANSFER` (4,097 frauds) and `CASH_OUT` (4,116 frauds). In `PAYMENT`, `CASH_IN`, and `DEBIT`, fraud prevalence is exactly 0.00%.
2. **Account Drainage Hallmark:** In 98.4% of fraudulent transfers, the origin account balance was liquidated completely to 0.00 (`orig_emptied = 1`).
3. **Target Leakage Exclusion:** `isFlaggedFraud` is a legacy heuristic (> 200,000 transfer) that caught only 16 frauds across 6.36 million rows. It is strictly excluded from feature extraction.
4. **Identifier Isolation:** Raw account strings (`C123456789`, `M987654321`) are high-cardinality nominal hashes. Only entity type classification (`is_dest_merchant = 1 if nameDest.startswith('M') else 0`) is utilized.

---

## 4. Domain Feature Engineering Pipeline

The system engineers **28 leak-free numerical and categorical features**:

| Category | Engineered Features | Description |
|---|---|---|
| **Temporal Dynamics** | `step`, `hour_of_day`, `day_of_week`, `sin_hour`, `cos_hour` | Hour index, calendar decomposition, and cyclical continuous sine/cosine representations. |
| **Transaction Amount** | `amount`, `log_amount`, `is_large_amount` | Raw amount, logarithmic scaling, and large transaction indicator (>= $200,000). |
| **Sender Balance Dynamics** | `oldbalanceOrg`, `newbalanceOrig`, `orig_balance_diff`, `orig_balance_error`, `orig_emptied`, `orig_depletion_ratio`, `amount_to_oldbalance_orig` | Origin account before/after balance, deduction discrepancy, liquidation flag, depletion ratio [0, 1], and balance drain ratio. |
| **Recipient Balance Dynamics** | `oldbalanceDest`, `newbalanceDest`, `dest_balance_diff`, `dest_balance_error`, `dest_zero_init_balance`, `amount_to_dest_oldbalance` | Destination account before/after balance, increment discrepancy, zero initial balance flag, and growth ratio. |
| **Entity & High Risk Type** | `is_dest_merchant`, `is_high_risk_type` | Merchant recipient indicator and high-risk type indicator (`TRANSFER` or `CASH_OUT`). |
| **Transaction Types (One-Hot)** | `type_CASH_IN`, `type_CASH_OUT`, `type_DEBIT`, `type_PAYMENT`, `type_TRANSFER` | One-hot encoded transaction mechanism indicators. |

`RobustScaler` is fitted strictly on the training partition (`X_train`) to eliminate test leakage.

---

## 5. Algorithms, Tuning & Threshold Calibration

The platform trains 6 distinct algorithms:
1. **Logistic Regression:** Regularized L2 penalty with balanced class weighting.
2. **Decision Tree:** Depth-constrained (`max_depth=10`, `min_samples_leaf=15`) with balanced class weights.
3. **Random Forest:** Ensemble of 120 balanced subsample trees (`max_depth=14`, `min_samples_split=15`).
4. **XGBoost:** Gradient boosted trees with positive class weighting (`scale_pos_weight=60.88`, `subsample=0.85`).
5. **LightGBM:** Fast gradient boosting (`num_leaves=31`, `scale_pos_weight=60.88`, `learning_rate=0.08`).
6. **Isolation Forest:** Unsupervised anomaly detection baseline (`contamination=0.016`).

Decision thresholds are optimized on the independent validation split (tuning over 91 threshold steps to maximize harmonic balance of F1 and F2), then evaluated exactly once on the unseen test set.

---

## 6. Empirical Benchmark Results (Test Set Evaluation)

Evaluated strictly on the untouched test partition containing **76,232 transactions (1,232 confirmed frauds and 75,000 legitimate transactions)**:

| Algorithm | Optimal Thresh | Accuracy | Recall | Precision | F1-Score | F2-Score | PR-AUC | ROC-AUC | Specificity | MCC | TP | FP | FN |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Random Forest (Selected)** | **0.8200** | **99.99%** | **99.59%** | **100.00%** | **0.9980** | **0.9968** | **0.9979** | **0.9999** | **100.00%** | **0.9979** | **1,227** | **0** | **5** |
| **LightGBM** | 0.4900 | 99.99% | 99.59% | 99.76% | 0.9968 | 0.9963 | 0.9979 | 0.9998 | 100.00% | 0.9967 | 1,227 | 3 | 5 |
| **Decision Tree** | 0.9300 | 99.99% | 99.43% | 99.92% | 0.9968 | 0.9953 | 0.9956 | 0.9972 | 100.00% | 0.9967 | 1,225 | 1 | 7 |
| **XGBoost** | 0.1000 | 99.98% | 99.68% | 99.27% | 0.9947 | 0.9959 | 0.9977 | 0.9998 | 99.99% | 0.9947 | 1,228 | 9 | 4 |
| **Logistic Regression** | 0.9100 | 99.41% | 87.82% | 78.41% | 0.8285 | 0.8576 | 0.9219 | 0.9963 | 99.60% | 0.8269 | 1,082 | 298 | 150 |
| **Isolation Forest (Unsupervised)**| 0.5000 | 97.43% | 21.02% | 11.83% | 0.1514 | 0.1824 | 0.0573 | 0.6976 | 98.68% | 0.1448 | 259 | 988 | 973 |

### Model Selection Rationale:
**Random Forest** achieved the highest composite utility: **99.59% Recall** (catching 1,227 out of 1,232 frauds), **100.00% Precision** (0 false alarms on 75,000 legitimate transactions), an **F2-Score of 0.9968**, and **Matthews Correlation Coefficient of 0.9979**.

---

## 7. SHAP Explainability & Risk Scoring Engine

- **TreeExplainer Integration:** Computes exact additive feature contributions ($\phi_i$) for every transaction.
- **Human-Readable Narratives:** Automatically maps non-linear SHAP attributions into domain-factual explanations (e.g., account drainage to $0.00, high-risk transfer channel, mule account zero initial balance).
- **Risk Scoring (0–100):**
  - `0 - 30`: Low Risk (Auto-approve)
  - `31 - 70`: Medium Risk (Secondary Authentication / Analyst Queue)
  - `71 - 100`: High Risk (Immediate Hold / Escalation)

---

## 8. Multi-Model Consensus & Disagreement Detection

The `/api/v1/ml/compare-predict` endpoint scores each incoming transaction across all 6 algorithms simultaneously:
- Reports individual probabilities and classification verdicts.
- Computes voting consensus (e.g. 6/6 Fraud Consensus).
- Flags model disagreements when boundary cases diverge, allowing security analysts to inspect borderline anomalies.

---

## 9. ML Model Laboratory & Operational Dashboard

The React frontend includes:
- **ML Model Lab (`/models/laboratory`):** Live model matrix, test set fraud counts, confusion matrices, feature importances, version checkpoints, and admin retraining controls.
- **Interactive Risk Prediction (`/predict`):** Real-time form with authentic PaySim presets, SHAP waterfall cards, and multi-model consensus breakdown.
- **Fraud Monitoring (`/monitoring`):** Real-time alert triage, investigative notes, and status management.
- **Analytics (`/analytics`):** Fraud trends over time, volume distribution by transaction type, and data drift tracking.
- **Simulation Console (`/simulation`):** Generates synthetic streaming transactions against the ML engine.

---

## 10. Backend Architecture & REST API Reference

Built on FastAPI with Pydantic V2 validation and dual PostgreSQL / SQLite persistence:

- `POST /api/v1/transactions/predict`: Evaluates transaction against production Random Forest + SHAP.
- `POST /api/v1/ml/compare-predict`: Evaluates transaction across all 6 models with consensus voting.
- `GET /api/v1/ml/comparison`: Returns complete benchmark results and confusion matrices.
- `GET /api/v1/ml/laboratory`: Returns full ML laboratory metrics and metadata.
- `POST /api/v1/ml/retrain`: Admin endpoint triggering background retraining on Hugging Face dataset.
- `GET /api/v1/ml/versions`: Returns model version checkpoints and rollback history.
- `GET /api/v1/analytics/monitoring`: Live data drift and feature divergence tracking.
- `GET /api/v1/analytics/summary`: Aggregate transaction metrics and fraud volumes.

---

## 11. Installation, CLI Commands & Setup Guide

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm

### Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Optionally set your Hugging Face access token:
```env
HF_TOKEN=hf_your_token_here
```

### Reproducible Machine Learning Commands
```bash
# 1. Download & verify Hugging Face dataset
python ml/data_loader.py

# 2. Run leak-free preprocessing and stratified temporal splitting
python ml/preprocessing.py

# 3. Train, tune, calibrate, and evaluate all algorithms
python -m ml.train

# Optional: Run on full 6.36M records (requires 16GB+ RAM)
python -m ml.train --full-dataset

# 4. Generate comparison curves and reports
python ml/compare_models.py
```

### Running Backend Server
```bash
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```
API Documentation: `http://localhost:8000/docs`

### Running Frontend Application
```bash
cd frontend
npm install
npm run dev
```
Access Console: `http://localhost:5173`

---

## 12. Verification Tests & Security Notice

> [!WARNING]
> **Academic Demonstration Mode:** FRAUDGUARD runs in single-user local demonstration mode (`DEMO_SINGLE_USER_MODE=true`) with direct access to the Dashboard and System Management without login barriers. **Do not expose this application publicly** without setting `DEMO_SINGLE_USER_MODE=false` and enabling authentication/HTTPS protection for administrative and retraining endpoints.

Run the automated test suite covering ML feature invariance, leak prevention, risk scoring, dataset analytics, and backend endpoints:
```bash
python -m pytest tests/ -v
```
All **17 integration and unit tests pass** in under 20 seconds.

---

## 13. Limitations & Roadmap

1. **Synthetic Simulation Origin:** PaySim is derived from an agent-based simulation of real mobile money behavior in an African country; real banking deployments should calibrate against proprietary production ledgers.
2. **Graph Entity Linkage:** Future versions will integrate Graph Neural Networks (GNN) to trace multi-hop mule networks across transaction graphs.
3. **Continuous Streaming:** Integration with Apache Kafka / Flink for sub-millisecond event streaming.
