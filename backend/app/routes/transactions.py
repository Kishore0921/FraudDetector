"""
Transaction Processing, Prediction, and History Routes.
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from backend.app.database.session import get_db
from backend.app.models.models import Transaction, Prediction, FraudAlert, User
from backend.app.schemas.schemas import (
    TransactionCreate,
    TransactionOut,
    TransactionPredictResponse,
    PredictionOut
)
from backend.app.routes.deps import get_current_user, get_predictor
from ml.predict import FraudPredictor

router = APIRouter(prefix="/transactions", tags=["Transactions"])


@router.post("/predict", response_model=TransactionPredictResponse, status_code=status.HTTP_201_CREATED)
def submit_and_predict_transaction(
    txn_in: TransactionCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user),
    predictor: FraudPredictor = Depends(get_predictor)
):
    # 1. Transform & predict with real ML pipeline
    txn_dict = {
        "step": txn_in.step,
        "type": txn_in.type.upper(),
        "amount": txn_in.amount,
        "nameOrig": txn_in.name_orig,
        "oldbalanceOrg": txn_in.oldbalance_org,
        "newbalanceOrig": txn_in.newbalance_orig,
        "nameDest": txn_in.name_dest,
        "oldbalanceDest": txn_in.oldbalance_dest,
        "newbalanceDest": txn_in.newbalance_dest,
    }

    pred_res = predictor.predict_transaction(txn_dict)

    # 2. Persist Transaction in DB
    user_id = current_user.id if current_user else None
    db_txn = Transaction(
        user_id=user_id,
        step=txn_in.step,
        type=txn_in.type.upper(),
        amount=txn_in.amount,
        name_orig=txn_in.name_orig,
        oldbalance_org=txn_in.oldbalance_org,
        newbalance_orig=txn_in.newbalance_orig,
        name_dest=txn_in.name_dest,
        oldbalance_dest=txn_in.oldbalance_dest,
        newbalance_dest=txn_in.newbalance_dest,
        is_simulated=False,
    )
    db.add(db_txn)
    db.flush()  # to obtain db_txn.id

    # 3. Persist Prediction record
    db_pred = Prediction(
        transaction_id=db_txn.id,
        is_fraud=pred_res["is_fraud"],
        fraud_probability=pred_res["fraud_probability"],
        risk_score=pred_res["risk_score"],
        risk_category=pred_res["risk_category"],
        decision_threshold=pred_res["decision_threshold"],
        model_version=pred_res["model_version"],
        summary_rationale=pred_res["summary_rationale"],
        shap_features=pred_res["top_contributing_features"],
    )
    db.add(db_pred)

    # 4. Create Fraud Alert if Medium or High Risk
    if pred_res["risk_score"] > 30:
        db_alert = FraudAlert(
            transaction_id=db_txn.id,
            risk_score=pred_res["risk_score"],
            risk_category=pred_res["risk_category"],
            status="PENDING",
            notes=pred_res["summary_rationale"],
        )
        db.add(db_alert)

    db.commit()
    db.refresh(db_txn)

    # Map to schema output
    prediction_out = PredictionOut(
        id=db_pred.id,
        is_fraud=db_pred.is_fraud,
        fraud_probability=db_pred.fraud_probability,
        risk_score=db_pred.risk_score,
        risk_category=db_pred.risk_category,
        severity=pred_res["severity"],
        decision_threshold=db_pred.decision_threshold,
        model_version=db_pred.model_version,
        recommendation=pred_res["recommendation"],
        summary_rationale=db_pred.summary_rationale,
        top_contributing_features=pred_res["top_contributing_features"],
        created_at=db_pred.created_at,
    )

    txn_out = TransactionOut(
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
        is_simulated=db_txn.is_simulated,
        created_at=db_txn.created_at,
        prediction=prediction_out,
    )

    return TransactionPredictResponse(transaction=txn_out, prediction=prediction_out)


@router.get("/", response_model=List[TransactionOut])
def list_transactions(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    search: Optional[str] = None,
    txn_type: Optional[str] = None,
    risk_category: Optional[str] = None,
    is_fraud_only: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Transaction).options(joinedload(Transaction.prediction))

    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            (Transaction.transaction_id.ilike(search_filter)) |
            (Transaction.name_orig.ilike(search_filter)) |
            (Transaction.name_dest.ilike(search_filter))
        )

    if txn_type:
        query = query.filter(Transaction.type == txn_type.upper())

    if risk_category:
        query = query.join(Transaction.prediction).filter(Prediction.risk_category == risk_category)

    if is_fraud_only is not None:
        if risk_category is None:
            query = query.join(Transaction.prediction)
        query = query.filter(Prediction.is_fraud == is_fraud_only)

    transactions = query.order_by(Transaction.id.desc()).offset(skip).limit(limit).all()

    result = []
    for t in transactions:
        pred_out = None
        if t.prediction:
            pred_out = PredictionOut(
                id=t.prediction.id,
                is_fraud=t.prediction.is_fraud,
                fraud_probability=t.prediction.fraud_probability,
                risk_score=t.prediction.risk_score,
                risk_category=t.prediction.risk_category,
                severity="high" if t.prediction.risk_score > 70 else ("medium" if t.prediction.risk_score > 30 else "low"),
                decision_threshold=t.prediction.decision_threshold,
                model_version=t.prediction.model_version,
                summary_rationale=t.prediction.summary_rationale,
                top_contributing_features=t.prediction.shap_features,
                created_at=t.prediction.created_at,
            )
        result.append(
            TransactionOut(
                id=t.id,
                transaction_id=t.transaction_id,
                step=t.step,
                type=t.type,
                amount=t.amount,
                name_orig=t.name_orig,
                oldbalance_org=t.oldbalance_org,
                newbalance_orig=t.newbalance_orig,
                name_dest=t.name_dest,
                oldbalance_dest=t.oldbalance_dest,
                newbalance_dest=t.newbalance_dest,
                is_simulated=t.is_simulated,
                created_at=t.created_at,
                prediction=pred_out,
            )
        )
    return result


@router.get("/{id}", response_model=TransactionOut)
def get_transaction_details(id: int, db: Session = Depends(get_db)):
    t = db.query(Transaction).options(joinedload(Transaction.prediction)).filter(Transaction.id == id).first()
    if not t:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")

    pred_out = None
    if t.prediction:
        pred_out = PredictionOut(
            id=t.prediction.id,
            is_fraud=t.prediction.is_fraud,
            fraud_probability=t.prediction.fraud_probability,
            risk_score=t.prediction.risk_score,
            risk_category=t.prediction.risk_category,
            severity="high" if t.prediction.risk_score > 70 else ("medium" if t.prediction.risk_score > 30 else "low"),
            decision_threshold=t.prediction.decision_threshold,
            model_version=t.prediction.model_version,
            summary_rationale=t.prediction.summary_rationale,
            top_contributing_features=t.prediction.shap_features,
            created_at=t.prediction.created_at,
        )

    return TransactionOut(
        id=t.id,
        transaction_id=t.transaction_id,
        step=t.step,
        type=t.type,
        amount=t.amount,
        name_orig=t.name_orig,
        oldbalance_org=t.oldbalance_org,
        newbalance_orig=t.newbalance_orig,
        name_dest=t.name_dest,
        oldbalance_dest=t.oldbalance_dest,
        newbalance_dest=t.newbalance_dest,
        is_simulated=t.is_simulated,
        created_at=t.created_at,
        prediction=pred_out,
    )
