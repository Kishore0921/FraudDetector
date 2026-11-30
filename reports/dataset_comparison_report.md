# Hugging Face Fraud Detection Datasets Audit & Comparison Report

**Generated:** 2026-12-01 00:21:18  
**Source Requirement:** Hugging Face Datasets exclusively.

---

## 1. Candidate Dataset Comparison

| Property | Candidate 1: PaySim Mobile Money | Candidate 2: European Credit Card |
|---|---|---|
| **Hugging Face ID** | `theman10/paysim` | `David-Egea/Creditcard-fraud-detection` |
| **Domain** | Mobile Money Transfers & Cash-Outs | Point-of-Sale Credit Card Transactions |
| **Total Rows** | 6,362,620 | 284,807 |
| **Fraud Cases** | 8,213 | 492 |
| **Fraud Prevalence** | 0.1291% (1 in 775) | 0.1727% (1 in 579) |
| **Raw File Size** | 470.67 MB (`paysim.csv`) | 143.84 MB (`creditcard.csv`) |
| **Feature Representation** | Explicit financial balances (`oldbalanceOrg`, `newbalanceOrig`, etc.) | 28 Anonymized PCA components (`V1` to `V28`) |
| **Temporal Granularity** | Hourly steps (1–743 hours, 31-day simulation) | Elapsed seconds from start (0–172,792 seconds) |
| **License** | Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0) | Open Data Commons Database License (ODbL) |

---

## 2. Feature Compatibility & Architecture Analysis

### PaySim Features (`theman10/paysim`):
- `step`: Maps simulation hour (1 to 743).
- `type`: Categorical transaction type (`CASH_OUT`, `PAYMENT`, `CASH_IN`, `TRANSFER`, `DEBIT`).
- `amount`: Transaction amount in local currency.
- `oldbalanceOrg` / `newbalanceOrig`: Origin account balance before and after transaction.
- `oldbalanceDest` / `newbalanceDest`: Destination account balance before and after transaction.
- `nameOrig` / `nameDest`: Account entity identifiers (M = Merchant, C = Customer).
- `isFraud`: Target ground-truth fraud label.
- `isFlaggedFraud`: Legacy simulation rule (transfer > 200,000; flagged only 16 cases). **Excluded from modeling to prevent target leakage.**

### Credit Card Features (`David-Egea/Creditcard-fraud-detection`):
- `Time`: Elapsed seconds.
- `V1` – `V28`: Latent orthogonal PCA components resulting from confidential dimensionality reduction.
- `Amount`: Transaction charge amount.
- `Class`: Binary indicator (1 = fraud, 0 = legit).

---

## 3. Strict Dataset Selection & Combination Verdict

> [!IMPORTANT]
> **VERDICT: INCOMPATIBLE FOR DIRECT CONCATENATION.**  
> Mixing `theman10/paysim` and `David-Egea/Creditcard-fraud-detection` into a single training matrix would require either null-filling all balance columns or inventing artificial PCA values for PaySim. This creates severe feature sparsity and distorts tree splits and linear weights.
> 
> As explicitly mandated in Section 1 of the Project Upgrade Specification:
> *"Only combine datasets when their feature definitions and label semantics are genuinely compatible. If they are incompatible, train separate models and report their performance separately. Never silently mix datasets with different fraud definitions."*

### Selected Primary Dataset:
`theman10/paysim` is selected as the primary enterprise transaction fraud detection dataset because:
1. It contains comprehensive sender and receiver balance dynamics before and after transactions.
2. It exhibits realistic mobile financial account drainage behavior (account takeover and unauthorized transfer followed by cash-out).
3. It contains 8,213 verified fraud cases, providing superior statistical power compared to the 492 fraud cases in creditcard.csv.
