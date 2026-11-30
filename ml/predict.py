"""
Prediction Engine Module for Online Transaction Fraud Detection.
Unifies feature extraction, scaling, inference, risk scoring, SHAP explainability,
and multi-model comparison across trained algorithms.
"""

import os
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

import json
import logging
from typing import Dict, Any, Union, List
import numpy as np
import pandas as pd
import joblib

from ml.feature_engineering import extract_features, FEATURE_COLUMNS
from ml.risk_scoring import RiskScoringService
from ml.explainability import SHAPExplainerService

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

MODELS_DIR = os.path.join(BASE_DIR, "models")


class FraudPredictor:
    def __init__(self, model_name: str = "best_model"):
        self.scaler = joblib.load(os.path.join(MODELS_DIR, "scaler.joblib"))
        self.model = joblib.load(os.path.join(MODELS_DIR, f"{model_name}.joblib"))
        
        # Load metadata
        metadata_path = os.path.join(MODELS_DIR, "best_model_metadata.json")
        with open(metadata_path, "r") as f:
            self.metadata = json.load(f)

        self.threshold = float(self.metadata.get("optimal_threshold", 0.5))
        self.risk_service = RiskScoringService(decision_threshold=self.threshold)
        self.explainer_service = SHAPExplainerService(model_path=os.path.join(MODELS_DIR, f"{model_name}.joblib"))

        # Cache other trained models for multi-model comparison
        self.auxiliary_models = {}
        for m_key in ["logistic_regression", "decision_tree", "random_forest", "xgboost", "lightgbm", "isolation_forest"]:
            m_path = os.path.join(MODELS_DIR, f"{m_key}.joblib")
            if os.path.exists(m_path):
                try:
                    self.auxiliary_models[m_key] = joblib.load(m_path)
                except Exception:
                    pass

    def predict_transaction(self, txn_dict: Dict[str, Any]) -> Dict[str, Any]:
        """
        Receives raw transaction dictionary, preprocesses, predicts fraud probability,
        calculates risk score, and computes SHAP feature attributions.
        """
        df_raw = pd.DataFrame([txn_dict])
        features_unscaled = extract_features(df_raw)
        features_clean = features_unscaled.replace([np.inf, -np.inf], 0.0).fillna(0.0)

        # Scale features using pre-fitted scaler
        features_scaled = self.scaler.transform(features_clean[FEATURE_COLUMNS])

        # Compute probability
        if hasattr(self.model, "predict_proba"):
            probs = self.model.predict_proba(features_scaled)[0]
            fraud_prob = float(probs[1])
        else:
            pred = self.model.predict(features_scaled)[0]
            fraud_prob = 1.0 if pred == 1 else 0.0

        # Calculate risk score & category
        risk_data = self.risk_service.calculate_risk(fraud_prob, custom_decision_threshold=self.threshold)

        # Compute real SHAP explanation
        top_factors = self.explainer_service.explain_instance(
            features_scaled=features_scaled,
            features_raw=features_clean,
            top_k=5
        )

        # Generate summary rationale
        if risk_data["is_flagged"]:
            top_reasons = [f["explanation"] for f in top_factors if f["impact_direction"] == "Increases Risk"][:2]
            summary_rationale = (
                f"Transaction flagged as high risk (Score: {risk_data['risk_score']}/100, "
                f"Probability: {risk_data['fraud_probability']*100:.2f}%). Primary drivers: "
                + ("; ".join(top_reasons) if top_reasons else "Deviations in transaction and balance metrics.")
            )
        else:
            summary_rationale = (
                f"Transaction evaluated as legitimate (Score: {risk_data['risk_score']}/100, "
                f"Probability: {risk_data['fraud_probability']*100:.2f}%). Metrics fall within baseline normal operating thresholds."
            )

        return {
            "is_fraud": bool(risk_data["is_flagged"]),
            "fraud_probability": risk_data["fraud_probability"],
            "risk_score": risk_data["risk_score"],
            "risk_category": risk_data["risk_category"],
            "severity": risk_data["severity"],
            "decision_threshold": risk_data["decision_threshold"],
            "recommendation": risk_data["recommendation"],
            "summary_rationale": summary_rationale,
            "top_contributing_features": top_factors,
            "model_version": self.metadata.get("version", "v2.0.0"),
            "selected_algorithm": self.metadata.get("selected_algorithm", "Random Forest"),
        }

    def predict_multi_model(self, txn_dict: Dict[str, Any]) -> Dict[str, Any]:
        """
        Runs inference across all trained algorithms (Logistic Regression, Decision Tree,
        Random Forest, XGBoost, LightGBM, and Isolation Forest) simultaneously.
        Computes consensus agreement and flags any disagreements between algorithms.
        """
        df_raw = pd.DataFrame([txn_dict])
        features_unscaled = extract_features(df_raw)
        features_clean = features_unscaled.replace([np.inf, -np.inf], 0.0).fillna(0.0)
        features_scaled = self.scaler.transform(features_clean[FEATURE_COLUMNS])

        all_results_meta = self.metadata.get("all_results", {})
        model_predictions = {}
        flags = []

        for m_key, m_obj in self.auxiliary_models.items():
            thresh = all_results_meta.get(m_key, {}).get("optimal_threshold", 0.5)
            alg_name = all_results_meta.get(m_key, {}).get("algorithm", m_key.replace("_", " ").title())

            if m_key == "isolation_forest":
                raw_score = -float(m_obj.score_samples(features_scaled)[0])
                # normalized anomaly indicator
                is_anom = bool(m_obj.predict(features_scaled)[0] == -1)
                prob = round(min(1.0, max(0.0, raw_score)), 4)
                flag = is_anom
            elif hasattr(m_obj, "predict_proba"):
                prob = float(m_obj.predict_proba(features_scaled)[0][1])
                flag = bool(prob >= thresh)
            else:
                pred = m_obj.predict(features_scaled)[0]
                prob = 1.0 if pred == 1 else 0.0
                flag = bool(prob >= thresh)

            model_predictions[m_key] = {
                "algorithm": alg_name,
                "probability": round(prob, 4),
                "threshold": round(thresh, 4),
                "is_fraud": flag,
            }
            flags.append(flag)

        fraud_votes = sum(flags)
        total_votes = len(flags)
        agreement_ratio = round(fraud_votes / max(total_votes, 1), 4)
        has_disagreement = fraud_votes > 0 and fraud_votes < total_votes

        primary_result = self.predict_transaction(txn_dict)

        return {
            "primary_prediction": primary_result,
            "multi_model_predictions": model_predictions,
            "consensus": {
                "fraud_votes": fraud_votes,
                "total_models": total_votes,
                "agreement_ratio": agreement_ratio,
                "has_disagreement": has_disagreement,
                "consensus_decision": "FRAUD" if agreement_ratio >= 0.5 else "LEGITIMATE",
            }
        }


if __name__ == "__main__":
    predictor = FraudPredictor()
    # Test sample: legitimate payment
    legit_sample = {
        "step": 1,
        "type": "PAYMENT",
        "amount": 9839.64,
        "nameOrig": "C1231006815",
        "oldbalanceOrg": 170136.0,
        "newbalanceOrig": 160296.36,
        "nameDest": "M1979787155",
        "oldbalanceDest": 0.0,
        "newbalanceDest": 0.0
    }
    # Test sample: known fraudulent transfer drain
    fraud_sample = {
        "step": 1,
        "type": "TRANSFER",
        "amount": 181.0,
        "nameOrig": "C1305486145",
        "oldbalanceOrg": 181.0,
        "newbalanceOrig": 0.0,
        "nameDest": "C553264065",
        "oldbalanceDest": 0.0,
        "newbalanceDest": 0.0
    }

    print("\n--- Testing Legitimate Sample ---")
    res_legit = predictor.predict_transaction(legit_sample)
    print(json.dumps(res_legit, indent=2))

    print("\n--- Testing Multi-Model Comparison on Fraud Sample ---")
    res_multi = predictor.predict_multi_model(fraud_sample)
    print(json.dumps(res_multi, indent=2))
