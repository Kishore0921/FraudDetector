# Exploratory Data Analysis (EDA) Report
**Project:** Online Transaction Fraud Detection System  
**Dataset:** PaySim Financial Fraud (theman10/paysim)  
**Total Records Analyzed:** 120,000  
**Features:** 11 columns  

---

## 1. Dataset Dimensions & Schema
- **Rows:** 120,000
- **Columns:** 11
- **Missing Values:** Zero missing values detected across all columns.
- **Duplicate Rows:** 0 duplicate rows.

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
- **Legitimate Transactions:** 119,880 (99.90%)
- **Fraudulent Transactions:** 120 (0.10%)
- **Imbalance Ratio:** ~999.0 to 1 (Severe Imbalance)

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
