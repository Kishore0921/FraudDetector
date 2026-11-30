"""
Unit and Integration Tests for Machine Learning Pipeline,
Feature Transformation, Risk Scoring, and SHAP Explainability.
"""

import os
import sys
import pytest
import numpy as np
import pandas as pd

# Add repo root to path
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from ml.feature_engineering import extract_features, FEATURE_COLUMNS
from ml.preprocessing import PreprocessingPipeline
from ml.risk_scoring import RiskScoringService
from ml.predict import FraudPredictor


@pytest.fixture
def legit_txn():
    return {
        "step": 1,
        "type": "PAYMENT",
        "amount": 9839.64,
        "nameOrig": "C1231006815",
        "oldbalanceOrg": 170136.0,
        "newbalanceOrig": 160296.36,
        "nameDest": "M1979787155",
        "oldbalanceDest": 0.0,
        "newbalanceDest": 0.0,
    }


@pytest.fixture
def fraud_txn():
    return {
        "step": 1,
        "type": "TRANSFER",
        "amount": 181.0,
        "nameOrig": "C1305486145",
        "oldbalanceOrg": 181.0,
        "newbalanceOrig": 0.0,
        "nameDest": "C553264065",
        "oldbalanceDest": 0.0,
        "newbalanceDest": 0.0,
    }


def test_feature_engineering_schema_invariance(legit_txn):
    """Verifies feature extraction output strictly matches the fixed schema."""
    df = pd.DataFrame([legit_txn])
    features = extract_features(df)
    assert list(features.columns) == FEATURE_COLUMNS
    assert len(features.columns) == len(FEATURE_COLUMNS)
    assert not features.isnull().any().any()


def test_feature_engineering_account_emptied(fraud_txn):
    """Verifies domain feature 'orig_emptied' triggers when sender balance is drained to zero."""
    df = pd.DataFrame([fraud_txn])
    features = extract_features(df)
    assert features["orig_emptied"].iloc[0] == 1
    assert features["type_TRANSFER"].iloc[0] == 1
    assert features["type_PAYMENT"].iloc[0] == 0


def test_risk_scoring_service():
    """Verifies calibrated risk scoring boundary logic."""
    service = RiskScoringService(low_threshold=30, high_threshold=70, decision_threshold=0.5)

    low_res = service.calculate_risk(0.15)
    assert low_res["risk_score"] == 15
    assert low_res["risk_category"] == "Low Risk"
    assert not low_res["is_flagged"]

    med_res = service.calculate_risk(0.55)
    assert med_res["risk_score"] == 55
    assert med_res["risk_category"] == "Medium Risk"
    assert med_res["is_flagged"]

    high_res = service.calculate_risk(0.85)
    assert high_res["risk_score"] == 85
    assert high_res["risk_category"] == "High Risk"
    assert high_res["is_flagged"]


def test_fraud_predictor_legitimate_instance(legit_txn):
    """Verifies end-to-end inference on legitimate retail transaction."""
    predictor = FraudPredictor()
    result = predictor.predict_transaction(legit_txn)

    assert "risk_score" in result
    assert "fraud_probability" in result
    assert "top_contributing_features" in result
    assert "summary_rationale" in result
    # Legitimate payment should receive low risk
    assert result["risk_score"] <= 30
    assert result["is_fraud"] is False


def test_fraud_predictor_fraudulent_instance(fraud_txn):
    """Verifies end-to-end inference on fraudulent transfer drain transaction."""
    predictor = FraudPredictor()
    result = predictor.predict_transaction(fraud_txn)

    assert result["risk_score"] > 70
    assert result["is_fraud"] is True
    assert result["risk_category"] == "High Risk"

    # Verify SHAP attributions exist and identify top factors
    features = result["top_contributing_features"]
    assert len(features) > 0
    top_feature_names = [f["feature"] for f in features]
    assert "orig_emptied" in top_feature_names or "type_TRANSFER" in top_feature_names


def test_multi_model_prediction_agreement(fraud_txn):
    """Verifies consensus across all algorithms for a high-risk fraudulent transaction."""
    predictor = FraudPredictor()
    result = predictor.predict_multi_model(fraud_txn)

    assert "primary_prediction" in result
    assert "multi_model_predictions" in result
    assert "consensus" in result

    models = result["multi_model_predictions"]
    assert "random_forest" in models
    assert "xgboost" in models
    assert "lightgbm" in models

    # At least 3 models must flag this obvious fraud
    assert result["consensus"]["fraud_votes"] >= 3
    assert result["consensus"]["consensus_decision"] == "FRAUD"


def test_leakage_exclusion_invariance():
    """Confirms isFlaggedFraud is strictly excluded from feature extraction and models."""
    sample_with_flag = {
        "step": 10,
        "type": "TRANSFER",
        "amount": 350000.0,
        "nameOrig": "C123456",
        "oldbalanceOrg": 350000.0,
        "newbalanceOrig": 0.0,
        "nameDest": "C999999",
        "oldbalanceDest": 0.0,
        "newbalanceDest": 0.0,
        "isFlaggedFraud": 1,
    }
    df = pd.DataFrame([sample_with_flag])
    feats = extract_features(df)
    assert "isFlaggedFraud" not in feats.columns
    assert len(feats.columns) == 28
