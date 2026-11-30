"""
Admin Management Routes: Users, Fraud Alerts, and System Health.
"""

from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from backend.app.database.session import get_db, engine
from backend.app.models.models import User, FraudAlert, Transaction, Prediction
from backend.app.schemas.schemas import UserOut, FraudAlertOut, AlertUpdate, PredictionOut
from backend.app.routes.deps import require_authenticated_user

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/users", response_model=List[UserOut])
def list_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(require_authenticated_user),
    db: Session = Depends(get_db)
):
    users = db.query(User).offset(skip).limit(limit).all()
    return users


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
    current_user: Optional[User] = Depends(require_authenticated_user),
    db: Session = Depends(get_db)
):
    alert = db.query(FraudAlert).filter(FraudAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")

    alert.status = update_data.status.upper()
    if update_data.notes:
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
    total_alerts = db.query(FraudAlert).count()
    pending_alerts = db.query(FraudAlert).filter(FraudAlert.status == "PENDING").count()
    total_users = db.query(User).count()

    db_driver = engine.dialect.name

    return {
        "status": "HEALTHY",
        "timestamp": datetime.utcnow().isoformat(),
        "database_backend": db_driver,
        "total_users": total_users,
        "total_transactions": total_txns,
        "total_fraud_alerts": total_alerts,
        "pending_investigations": pending_alerts,
        "active_models": [
            "Random Forest (Production)",
            "XGBoost",
            "Decision Tree",
            "Logistic Regression",
            "LightGBM",
            "Isolation Forest (Anomaly Detection)"
        ],
    }
