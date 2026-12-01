"""
System Management & Monitoring Routes: Fraud Alerts, System Health, Model & Dataset Status.
"""

import os
import json
from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from backend.app.core.config import settings
from backend.app.database.session import get_db, engine
from backend.app.models.models import User, FraudAlert, Transaction, Prediction
from backend.app.schemas.schemas import FraudAlertOut, AlertUpdate, PredictionOut
from backend.app.routes.deps import get_current_user
from backend.app.services.dataset_analytics import compute_dataset_analytics

router = APIRouter(prefix="/admin", tags=["System Management"])

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
METADATA_FILE = os.path.join(BASE_DIR, "models", "best_model_metadata.json")


@router.get("/alerts", response_model=List[FraudAlertOut])
def list_fraud_alerts(
    alert_status: Optional[str] = None,
    risk_category: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db)
):
    query = (
        db.query(FraudAlert)
        .options(
            joinedload(FraudAlert.transaction).joinedload(Transaction.prediction)
        )
    )
    if alert_status:
        query = query.filter(FraudAlert.status == alert_status.upper())
    if risk_category:
        query = query.filter(FraudAlert.risk_category == risk_category)

    alerts = query.order_by(FraudAlert.id.desc()).offset(skip).limit(limit).all()

    result = []
    for a in alerts:
        txn = a.transaction
        pred = txn.prediction if txn else None
        pred_out = None
        if pred:
            pred_out = PredictionOut(
                id=pred.id,
                is_fraud=pred.is_fraud,
                fraud_probability=pred.fraud_probability,
                risk_score=pred.risk_score,
                risk_category=pred.risk_category,
                severity="high" if pred.risk_score > 70 else "medium",
                decision_threshold=pred.decision_threshold,
                model_version=pred.model_version,
                summary_rationale=pred.summary_rationale,
                top_contributing_features=pred.shap_features,
                created_at=pred.created_at,
            )

        result.append(
            FraudAlertOut(
                id=a.id,
                transaction_id=a.transaction_id,
                transaction_ref=txn.transaction_id if txn else f"TXN-{a.transaction_id}",
                amount=txn.amount if txn else 0.0,
                type=txn.type if txn else "UNKNOWN",
                risk_score=a.risk_score,
                risk_category=a.risk_category,
                status=a.status,
                notes=a.notes,
                reviewer_id=a.reviewer_id,
                created_at=a.created_at,
                updated_at=a.updated_at,
                prediction=pred_out,
            )
        )
    return result


@router.patch("/alerts/{alert_id}")
def update_fraud_alert_status(
    alert_id: int,
    update_data: AlertUpdate,
    current_user: Optional[User] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not settings.DEMO_SINGLE_USER_MODE and current_user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")

    alert = db.query(FraudAlert).filter(FraudAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")

    alert.status = update_data.status.upper()
    if update_data.notes is not None:
        alert.notes = update_data.notes
    if current_user:
        alert.reviewer_id = current_user.id

    db.commit()
    db.refresh(alert)
    return {
        "message": f"Alert {alert_id} successfully updated to status {alert.status}",
        "alert_id": alert.id,
        "new_status": alert.status
    }


@router.get("/system-stats")
def get_system_statistics(db: Session = Depends(get_db)):
    total_txns = db.query(Transaction).count()
    total_preds = db.query(Prediction).count()
    total_alerts = db.query(FraudAlert).count()
    pending_alerts = db.query(FraudAlert).filter(FraudAlert.status == "PENDING").count()

    db_driver = engine.dialect.name

    model_info = {}
    if os.path.exists(METADATA_FILE):
        try:
            with open(METADATA_FILE, "r", encoding="utf-8") as f:
                meta = json.load(f)
                model_info = {
                    "selected_algorithm": meta.get("selected_algorithm"),
                    "version": meta.get("version", "v2.0.0"),
                    "training_date": meta.get("training_date"),
                    "optimal_threshold": meta.get("optimal_threshold"),
                    "f1_score": meta.get("evaluation_metrics", {}).get("f1_score"),
                    "recall": meta.get("evaluation_metrics", {}).get("recall"),
                    "precision": meta.get("evaluation_metrics", {}).get("precision"),
                    "algorithms_trained": [v.get("algorithm") for v in meta.get("all_results", {}).values()],
                }
        except Exception:
            model_info = {}

    dataset_info = {}
    try:
        ds = compute_dataset_analytics()
        dataset_info = {
            "dataset_id": ds.get("dataset_id"),
            "license": ds.get("license"),
            "total_records": ds.get("summary", {}).get("total_transactions"),
            "fraud_records": ds.get("summary", {}).get("fraudulent_transactions"),
            "active_training_pool": ds.get("training_splits", {}).get("active_dataset_records"),
        }
    except Exception:
        dataset_info = {}

    return {
        "status": "HEALTHY",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "database_backend": db_driver,
        "demo_single_user_mode": settings.DEMO_SINGLE_USER_MODE,
        "security_notice": (
            "Running in single-user academic demonstration mode. "
            "Do not expose publicly without enabling access control (DEMO_SINGLE_USER_MODE=false) and HTTPS."
        ),
        "total_transactions": total_txns,
        "total_predictions": total_preds,
        "total_fraud_alerts": total_alerts,
        "pending_investigations": pending_alerts,
        "model_info": model_info,
        "dataset_info": dataset_info,
        "active_models": model_info.get("algorithms_trained") or [
            "Random Forest",
            "XGBoost",
            "Decision Tree",
            "Logistic Regression",
            "LightGBM",
            "Isolation Forest (Unsupervised)",
        ],
    }
