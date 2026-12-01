"""
Machine Learning Model Comparison, Metrics, Laboratory, and Inference Endpoints.
"""

import os
import sys
import json
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks

from backend.app.schemas.schemas import (
    ModelComparisonResponse,
    ModelComparisonItem,
    ModelMetricSet,
    MultiModelComparisonResponse,
    TransactionCreate,
    ModelRetrainRequest,
    ModelRetrainResponse,
)
from backend.app.core.config import settings
from backend.app.routes.deps import get_predictor, get_current_user
from backend.app.models.models import User
from ml.predict import FraudPredictor
from ml.train import train_and_evaluate_all

router = APIRouter(prefix="/ml", tags=["Machine Learning"])

MODELS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))), "models")
METADATA_FILE = os.path.join(MODELS_DIR, "best_model_metadata.json")
VERSIONS_DIR = os.path.join(MODELS_DIR, "versions")


@router.get("/comparison", response_model=ModelComparisonResponse)
def get_model_comparison():
    if not os.path.exists(METADATA_FILE):
        raise HTTPException(status_code=404, detail="Model metadata not found. Train models first.")

    with open(METADATA_FILE, "r") as f:
        data = json.load(f)

    all_results = data.get("all_results", {})
    items = []
    for key, spec in all_results.items():
        tm = spec["test_metrics"]
        metric_set = ModelMetricSet(
            accuracy=tm["accuracy"],
            precision=tm["precision"],
            recall=tm["recall"],
            f1_score=tm["f1_score"],
            f2_score=tm.get("f2_score", 0.0),
            specificity=tm.get("specificity", 0.0),
            false_positive_rate=tm.get("false_positive_rate", 0.0),
            false_negative_rate=tm.get("false_negative_rate", 0.0),
            matthews_corrcoef=tm.get("matthews_corrcoef", 0.0),
            roc_auc=tm["roc_auc"],
            pr_auc=tm["pr_auc"],
            threshold=tm.get("threshold", spec.get("optimal_threshold", 0.5)),
            confusion_matrix=tm["confusion_matrix"],
            support=tm.get("support"),
        )
        val_f1 = spec.get("validation_metrics", {}).get("f1_score") if isinstance(spec.get("validation_metrics"), dict) else spec.get("val_f1")
        items.append(ModelComparisonItem(
            algorithm=spec["algorithm"],
            key=key,
            optimal_threshold=spec["optimal_threshold"],
            val_f1=val_f1,
            training_duration_seconds=spec.get("training_duration_seconds"),
            test_metrics=metric_set,
            feature_importance=spec.get("feature_importance", {}),
        ))

    return ModelComparisonResponse(
        selected_algorithm=data.get("selected_algorithm", "Random Forest"),
        selected_key=data.get("selected_key", "random_forest"),
        version=data.get("version", "v2.0.0"),
        dataset_source=data.get("dataset_source", "Hugging Face (theman10/paysim)"),
        training_date=data.get("training_date", datetime.now(timezone.utc).isoformat()),
        optimal_threshold=data.get("optimal_threshold", 0.82),
        test_fraud_cases=data.get("test_fraud_cases", 1232),
        test_legitimate_cases=data.get("test_legitimate_cases", 75000),
        models=items,
    )


@router.post("/compare-predict", response_model=MultiModelComparisonResponse)
def compare_transaction_across_models(
    txn: TransactionCreate,
    predictor: FraudPredictor = Depends(get_predictor)
):
    """
    Evaluates a transaction across all 6 independently trained models.
    Returns individual model probabilities, thresholds, classifications, and consensus disagreement analysis.
    """
    txn_dict = {
        "step": txn.step,
        "type": txn.type,
        "amount": txn.amount,
        "nameOrig": txn.name_orig,
        "oldbalanceOrg": txn.oldbalance_org,
        "newbalanceOrig": txn.newbalance_orig,
        "nameDest": txn.name_dest,
        "oldbalanceDest": txn.oldbalance_dest,
        "newbalanceDest": txn.newbalance_dest,
    }
    multi_res = predictor.predict_multi_model(txn_dict)
    return multi_res


@router.get("/metadata")
def get_active_model_metadata():
    if not os.path.exists(METADATA_FILE):
        raise HTTPException(status_code=404, detail="Model metadata not found.")
    with open(METADATA_FILE, "r") as f:
        data = json.load(f)
    return {
        "selected_algorithm": data["selected_algorithm"],
        "selected_key": data["selected_key"],
        "version": data.get("version", "v2.0.0"),
        "training_date": data["training_date"],
        "dataset_source": data.get("dataset_source", "Hugging Face (theman10/paysim)"),
        "optimal_threshold": data["optimal_threshold"],
        "evaluation_metrics": data["evaluation_metrics"],
        "test_fraud_cases": data.get("test_fraud_cases"),
        "test_legitimate_cases": data.get("test_legitimate_cases"),
        "feature_count": len(data.get("feature_names", [])),
    }


@router.get("/features")
def get_feature_importances():
    if not os.path.exists(METADATA_FILE):
        raise HTTPException(status_code=404, detail="Model metadata not found.")
    with open(METADATA_FILE, "r") as f:
        data = json.load(f)

    selected_key = data["selected_key"]
    importances = data["all_results"][selected_key].get("feature_importance", {})
    sorted_items = sorted(importances.items(), key=lambda x: x[1], reverse=True)
    return [{"feature": k, "importance": v} for k, v in sorted_items]


@router.get("/versions")
def list_model_versions():
    """
    Lists all saved model version checkpoints and their metadata.
    """
    versions = []
    if os.path.exists(VERSIONS_DIR):
        for v_name in os.listdir(VERSIONS_DIR):
            v_path = os.path.join(VERSIONS_DIR, v_name)
            meta_path = os.path.join(v_path, "metadata.json")
            if os.path.isdir(v_path) and os.path.exists(meta_path):
                with open(meta_path, "r") as f:
                    v_meta = json.load(f)
                versions.append({
                    "version": v_name,
                    "date": v_meta.get("training_date"),
                    "algorithm": v_meta.get("selected_algorithm"),
                    "f1_score": v_meta.get("evaluation_metrics", {}).get("f1_score"),
                    "recall": v_meta.get("evaluation_metrics", {}).get("recall"),
                })
    return versions


@router.post("/retrain", response_model=ModelRetrainResponse)
def trigger_retraining(
    request: ModelRetrainRequest,
    background_tasks: BackgroundTasks,
    current_user: Optional[User] = Depends(get_current_user),
):
    """
    Triggers automated retraining on Hugging Face dataset.
    Protected when DEMO_SINGLE_USER_MODE=false (requires admin auth).
    """
    if not settings.DEMO_SINGLE_USER_MODE:
        if current_user is None or current_user.role != "admin":
            raise HTTPException(status_code=403, detail="Admin authorization required to trigger model retraining.")

    # Retraining in background
    def safe_retrain():
        try:
            train_and_evaluate_all(full_dataset=False)
        except Exception as e:
            print(f"Background retraining error: {e}")

    background_tasks.add_task(safe_retrain)

    return ModelRetrainResponse(
        status="IN_PROGRESS",
        message="Model retraining initiated asynchronously on Hugging Face dataset.",
        version="v2.0.0-retrain",
        start_time=datetime.now(timezone.utc).isoformat()
    )
