"""
Real-Time Transaction Simulation Module.
Loads actual test instances or authentic simulation vectors, processes them sequentially
through the trained ML pipeline, flags suspicious events, and labels them as simulated.
"""

import os
import random
import logging
from typing import List, Dict, Any
import pandas as pd
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.database.session import get_db
from backend.app.models.models import Transaction, Prediction, FraudAlert
from backend.app.schemas.schemas import SimulationRequest, TransactionOut, PredictionOut
from backend.app.routes.deps import get_predictor
from ml.predict import FraudPredictor

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/simulation", tags=["Simulation"])

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))
RAW_DATA_FILE = os.path.join(BASE_DIR, "dataset", "raw", "raw_transactions.csv")


@router.get("/sample-inputs")
def get_sample_inputs():
    """
    Returns curated authentic test samples (both legitimate and fraudulent)
    to facilitate immediate evaluation and demo testing in the frontend interface.
    """
    return {
        "legitimate_samples": [
            {
                "title": "Standard Merchant Payment",
                "step": 1,
                "type": "PAYMENT",
                "amount": 1864.28,
                "name_orig": "C1231006815",
                "oldbalance_org": 21249.0,
                "newbalance_orig": 19384.72,
                "name_dest": "M1979787155",
                "oldbalance_dest": 0.0,
                "newbalance_dest": 0.0,
                "description": "Routine retail grocery purchase. Normal sender balance reduction to merchant destination."
            },
            {
                "title": "Legitimate Cash-In Deposit",
                "step": 2,
                "type": "CASH_IN",
                "amount": 258355.42,
                "name_orig": "C547348912",
                "oldbalance_org": 50000.0,
                "newbalance_orig": 308355.42,
                "name_dest": "C892348210",
                "oldbalance_dest": 100000.0,
                "newbalance_dest": 100000.0,
                "description": "Legitimate balance replenishment via banking channel."
            }
        ],
        "fraudulent_samples": [
            {
                "title": "Account Takeover Balance Drain (Transfer)",
                "step": 1,
                "type": "TRANSFER",
                "amount": 181.0,
                "name_orig": "C1305486145",
                "oldbalance_org": 181.0,
                "newbalance_orig": 0.0,
                "name_dest": "C553264065",
                "oldbalance_dest": 0.0,
                "newbalance_dest": 0.0,
                "description": "Fraudulent transfer completely wiping out the victim account balance to an unverified recipient."
            },
            {
                "title": "Rapid Cash-Out Liquidation",
                "step": 1,
                "type": "CASH_OUT",
                "amount": 181.0,
                "name_orig": "C840083671",
                "oldbalance_org": 181.0,
                "newbalance_orig": 0.0,
                "name_dest": "C38997010",
                "oldbalance_dest": 21182.0,
                "newbalance_dest": 0.0,
                "description": "Second phase of transfer-and-cashout attack: immediate cash extraction following transfer."
            },
            {
                "title": "High-Value Account Liquidation",
                "step": 12,
                "type": "TRANSFER",
                "amount": 2806000.0,
                "name_orig": "C2018938120",
                "oldbalance_org": 2806000.0,
                "newbalance_orig": 0.0,
                "name_dest": "C999382104",
                "oldbalance_dest": 0.0,
                "newbalance_dest": 0.0,
                "description": "Large-scale financial siphon draining 100% of an enterprise account to a zero-balance mule."
            }
        ]
    }


@router.post("/run", response_model=List[TransactionOut])
def run_simulation(
    req: SimulationRequest,
    db: Session = Depends(get_db),
    predictor: FraudPredictor = Depends(get_predictor)
):
    """
    Simulates a sequence of transactions, runs them through the trained model,
    saves predictions and alerts, and returns the outcomes immediately.
    """
    records = []
    if os.path.exists(RAW_DATA_FILE):
        df_raw = pd.read_csv(RAW_DATA_FILE)
        # Select balanced mix according to request
        if req.include_fraud:
            fraud_pool = df_raw[df_raw["isFraud"] == 1]
            legit_pool = df_raw[df_raw["isFraud"] == 0]
            n_fraud = min(max(1, req.num_transactions // 3), len(fraud_pool))
            n_legit = req.num_transactions - n_fraud
            sampled_frauds = fraud_pool.sample(n_fraud, replace=True)
            sampled_legit = legit_pool.sample(n_legit, replace=True)
            sampled = pd.concat([sampled_frauds, sampled_legit]).sample(frac=1.0)
        else:
            sampled = df_raw[df_raw["isFraud"] == 0].sample(req.num_transactions, replace=True)

        for _, row in sampled.iterrows():
            records.append({
                "step": int(row["step"]),
                "type": str(row["type"]),
                "amount": float(row["amount"]),
                "name_orig": str(row["nameOrig"]),
                "oldbalance_org": float(row["oldbalanceOrg"]),
                "newbalance_orig": float(row["newbalanceOrig"]),
                "name_dest": str(row["nameDest"]),
                "oldbalance_dest": float(row["oldbalanceDest"]),
                "newbalance_dest": float(row["newbalanceDest"]),
            })
    else:
        # Fallback simulation items
        samples = get_sample_inputs()
        source_items = samples["fraudulent_samples"] + samples["legitimate_samples"]
        for _ in range(req.num_transactions):
            item = random.choice(source_items).copy()
            item.pop("title", None)
            item.pop("description", None)
            records.append(item)

    results = []
    for r in records:
        pred_dict = predictor.predict_transaction({
            "step": r["step"],
            "type": r["type"],
            "amount": r["amount"],
            "nameOrig": r["name_orig"],
            "oldbalanceOrg": r["oldbalance_org"],
            "newbalanceOrig": r["newbalance_orig"],
            "nameDest": r["name_dest"],
            "oldbalanceDest": r["oldbalance_dest"],
            "newbalanceDest": r["newbalance_dest"],
        })

        db_txn = Transaction(
            step=r["step"],
            type=r["type"],
            amount=r["amount"],
            name_orig=r["name_orig"],
            oldbalance_org=r["oldbalance_org"],
            newbalance_orig=r["newbalance_orig"],
            name_dest=r["name_dest"],
            oldbalance_dest=r["oldbalance_dest"],
            newbalance_dest=r["newbalance_dest"],
            is_simulated=True,
        )
        db.add(db_txn)
        db.flush()

        db_pred = Prediction(
            transaction_id=db_txn.id,
            is_fraud=pred_dict["is_fraud"],
            fraud_probability=pred_dict["fraud_probability"],
            risk_score=pred_dict["risk_score"],
            risk_category=pred_dict["risk_category"],
            decision_threshold=pred_dict["decision_threshold"],
            model_version=pred_dict["model_version"],
            summary_rationale=pred_dict["summary_rationale"],
            shap_features=pred_dict["top_contributing_features"],
        )
        db.add(db_pred)

        if pred_dict["risk_score"] > 30:
            db_alert = FraudAlert(
                transaction_id=db_txn.id,
                risk_score=pred_dict["risk_score"],
                risk_category=pred_dict["risk_category"],
                status="PENDING",
                notes=f"[SIMULATED] {pred_dict['summary_rationale']}",
            )
            db.add(db_alert)

        pred_out = PredictionOut(
            id=db_pred.id,
            is_fraud=db_pred.is_fraud,
            fraud_probability=db_pred.fraud_probability,
            risk_score=db_pred.risk_score,
            risk_category=db_pred.risk_category,
            severity=pred_dict["severity"],
            decision_threshold=db_pred.decision_threshold,
            model_version=db_pred.model_version,
            recommendation=pred_dict["recommendation"],
            summary_rationale=db_pred.summary_rationale,
            top_contributing_features=pred_dict["top_contributing_features"],
            created_at=db_pred.created_at,
        )

        results.append(
            TransactionOut(
                id=db_txn.id,
                transaction_id=db_txn.transaction_id,
                step=db_txn.step,
                type=db_txn.type,
                amount=db_txn.amount,
                name_orig=db_txn.name_orig,
                oldbalance_org=db_txn.oldbalance_org,
                newbalance_orig=db_txn.newbalance_orig,
                name_dest=db_txn.name_dest,
                oldbalance_dest=db_txn.oldbalance_dest,
                newbalance_dest=db_txn.newbalance_dest,
                is_simulated=True,
                created_at=db_txn.created_at,
                prediction=pred_out,
            )
        )

    db.commit()
    return results
