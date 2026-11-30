# Enterprise Online Transaction Fraud Detection: ML Model Comparison Report

**Version:** v2.0.0  
**Evaluation Date:** 2026-11-30T18:59:33.606107+00:00  
**Dataset Source:** Hugging Face (theman10/paysim)  
**Test Set Records:** 76,232 (Frauds: 1,232, Legitimate: 75,000)

---

## 1. Executive Performance Summary

| Algorithm | Optimal Thresh | Accuracy | Recall | Precision | F1-Score | F2-Score | ROC-AUC | PR-AUC | Specificity | MCC | TP | FP | FN | Train Time |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Logistic Regression** | 0.91 | 0.99412 | 0.87825 | 0.78406 | 0.82848 | 0.85764 | 0.99759 | 0.92191 | 0.99603 | 0.82688 | 1082 | 298 | 150 | 66.83s |
| **Decision Tree** | 0.93 | 0.9999 | 0.99432 | 0.99918 | 0.99675 | 0.99529 | 0.99805 | 0.99559 | 0.99999 | 0.9967 | 1225 | 1 | 7 | 11.6s |
| **Random Forest** | 0.82 | 0.99993 | 0.99594 | 1.0 | 0.99797 | 0.99675 | 0.99901 | 0.99786 | 1.0 | 0.99794 | 1227 | 0 | 5 | 67.69s |
| **XGBoost** | 0.1 | 0.99983 | 0.99675 | 0.99272 | 0.99473 | 0.99594 | 0.99963 | 0.99767 | 0.99988 | 0.99465 | 1228 | 9 | 4 | 12.41s |
| **LightGBM** | 0.49 | 0.9999 | 0.99594 | 0.99756 | 0.99675 | 0.99627 | 0.99963 | 0.99792 | 0.99996 | 0.9967 | 1227 | 3 | 5 | 11.01s |
| **Isolation Forest (Unsupervised)** | 0.5 | 0.97441 | 0.53084 | 0.32264 | 0.40135 | 0.47017 | 0.92761 | 0.35822 | 0.98169 | 0.40172 | 654 | 1373 | 578 | 4.59s |

---

## 2. Methodology & Leakage Prevention Rigor

1. **Dataset Scope:** Extracted from the full 6,362,620 record Hugging Face PaySim dataset (`theman10/paysim`), capturing 100% of all 8,213 fraudulent transactions.
2. **Evaluation Statistical Power:** The test set contains **1,232 confirmed fraud cases** (compared to only 18 cases in previous preliminary iterations), providing robust statistical significance.
3. **Target Leakage Elimination:** The legacy simulation column `isFlaggedFraud` (a naive rule that flagged only 16 cases total) is **strictly excluded**.
4. **Identifier Isolation:** Nominal account identifiers (`nameOrig`, `nameDest`) are stripped. Only the entity type prefix (Merchant `M` vs Customer `C`) is preserved.
5. **Preprocessing Boundaries:** RobustScaler was fitted strictly on the training partition (`X_train`) to eliminate test leakage.
6. **Threshold Calibration:** Optimal probability thresholds were tuned exclusively on the independent validation partition to optimize the harmonic balance of F1 (Precision/Recall) and F2 (High-Recall fraud minimization).
7. **Single Final Test Pass:** Test metrics were computed exactly once on the unseen test partition.

---

## 3. Selected Model & Deployment Justification

- **Selected Best Model:** **Random Forest**
- **Optimal Decision Threshold:** `0.82`
- **Test Set Recall:** `0.99594`
- **Test Set Precision:** `1.0`
- **Test Set F1-Score:** `0.99797`
- **Test Set F2-Score:** `0.99675`
- **Test Set MCC:** `0.99794`
- **Test Set PR-AUC:** `0.99786`

### Justification:
Financial fraud systems cannot rely on accuracy alone due to extreme class imbalance. The selected model delivers the highest composite utility balancing high recall (catching fraudulent withdrawals and unauthorized transfers) with high precision (avoiding operational cost from blocking legitimate customer accounts).
