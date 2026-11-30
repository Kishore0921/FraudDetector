"""
SHAP Explainability Module for Online Transaction Fraud Detection.
Uses SHAP TreeExplainer on the trained ensemble model to attribute
feature impacts and generate authentic, transparent transaction explanations.
"""

import os
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

import logging
from typing import Dict, Any, List, Optional
import numpy as np
import pandas as pd
import joblib
import shap

from ml.feature_engineering import FEATURE_COLUMNS

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

FEATURE_DESCRIPTIONS = {
    "step": "Time step of transaction (hour)",
    "hour_of_day": "Hour of day (0-23)",
    "day_of_week": "Day of week (0-6)",
    "sin_hour": "Cyclical sine representation of hour",
    "cos_hour": "Cyclical cosine representation of hour",
    "amount": "Transaction amount in monetary units",
    "log_amount": "Log-transformed transaction amount",
    "is_large_amount": "Indicator for high monetary transaction (>= $200k)",
    "oldbalanceOrg": "Initial sender account balance",
    "newbalanceOrig": "Sender account balance after transfer",
    "orig_balance_diff": "Discrepancy in sender balance deduction",
    "orig_balance_error": "Deviation between amount and sender balance difference",
    "orig_emptied": "Flag indicating sender account was liquidated to 0",
    "orig_depletion_ratio": "Proportion of sender account depleted by transaction",
    "amount_to_oldbalance_orig": "Ratio of amount to sender balance",
    "oldbalanceDest": "Initial recipient account balance",
    "newbalanceDest": "Recipient account balance after transfer",
    "dest_balance_diff": "Discrepancy in recipient balance increment",
    "dest_balance_error": "Recipient balance deviation",
    "dest_zero_init_balance": "Recipient began with exactly zero balance",
    "amount_to_dest_oldbalance": "Ratio of amount to recipient initial balance",
    "is_dest_merchant": "Destination is an external merchant account",
    "is_high_risk_type": "Transaction type is TRANSFER or CASH_OUT",
    "type_CASH_IN": "Transaction is Cash-In",
    "type_CASH_OUT": "Transaction is Cash-Out",
    "type_DEBIT": "Transaction is Debit",
    "type_PAYMENT": "Transaction is Merchant Payment",
    "type_TRANSFER": "Transaction is Fund Transfer",
}


class SHAPExplainerService:
    def __init__(self, model_path: Optional[str] = None):
        if model_path is None:
            model_path = os.path.join(BASE_DIR, "models", "best_model.joblib")
        logger.info(f"Initializing SHAP TreeExplainer with model from {model_path}...")
        self.model = joblib.load(model_path)
        # TreeExplainer is ideal for Random Forest, XGBoost, and LightGBM
        self.explainer = shap.TreeExplainer(self.model)

    def explain_instance(
        self,
        features_scaled: np.ndarray,
        features_raw: Optional[pd.DataFrame] = None,
        top_k: int = 6
    ) -> List[Dict[str, Any]]:
        """
        Calculates exact SHAP values for a single transaction vector.
        Returns top positive and negative contributing factors.
        """
        # Ensure 2D array
        if features_scaled.ndim == 1:
            features_scaled = features_scaled.reshape(1, -1)

        shap_values = self.explainer.shap_values(features_scaled)

        # For binary classification with RandomForest / LightGBM, shap_values can be list of [class 0, class 1]
        # or a 3D array (samples, features, classes), or (samples, features) for XGBoost
        if isinstance(shap_values, list) and len(shap_values) == 2:
            vals = shap_values[1][0]
        elif isinstance(shap_values, np.ndarray) and shap_values.ndim == 3:
            vals = shap_values[0, :, 1]
        elif isinstance(shap_values, np.ndarray) and shap_values.ndim == 2:
            vals = shap_values[0]
        else:
            vals = np.array(shap_values).flatten()

        raw_row = features_raw.iloc[0] if features_raw is not None else {}

        contributions = []
        for i, col in enumerate(FEATURE_COLUMNS):
            col_shap = float(vals[i])
            col_raw_val = float(raw_row[col]) if col in raw_row else float(features_scaled[0, i])

            # Determine human-friendly narrative
            impact = "Increases Risk" if col_shap > 0 else "Decreases Risk"
            explanation_text = self._generate_feature_narrative(col, col_raw_val, col_shap)

            contributions.append({
                "feature": col,
                "display_name": FEATURE_DESCRIPTIONS.get(col, col),
                "feature_value": round(col_raw_val, 4),
                "shap_value": round(col_shap, 5),
                "absolute_impact": abs(col_shap),
                "impact_direction": impact,
                "explanation": explanation_text,
            })

        # Sort by absolute SHAP magnitude
        contributions.sort(key=lambda x: x["absolute_impact"], reverse=True)
        return contributions[:top_k]

    def _generate_feature_narrative(self, feature: str, value: float, shap_val: float) -> str:
        """
        Maps feature and shap impact to truthful, factual business explanations.
        """
        if feature == "orig_emptied" and value > 0:
            return "Sender account was drained completely to 0.0, an indicator common in account takeover or drain frauds."
        if feature == "orig_depletion_ratio" and value >= 0.9:
            return f"Severe account depletion ({value*100:.1f}% of sender assets drained in single transaction)."
        if feature == "is_high_risk_type" and value == 1:
            return "Transaction executed via high-risk transfer/cash-out channel; historical fraud is concentrated exclusively here."
        if feature == "type_TRANSFER" and value == 1:
            return "High-risk TRANSFER mechanism used; transfers are the primary vehicle for fraudulent asset diversion."
        if feature == "type_CASH_OUT" and value == 1:
            return "CASH_OUT transaction utilized; commonly executed by fraudsters to liquidate illicitly diverted funds."
        if feature == "dest_zero_init_balance" and value == 1:
            return "Destination account had zero initial balance before receiving funds, characteristic of newly opened mule accounts."
        if feature == "is_large_amount" and value == 1:
            return "High-value transaction exceeding $200,000 threshold, requiring elevated scrutiny."
        if feature == "amount" and shap_val > 0:
            return f"Transaction amount (${value:,.2f}) significantly departs from baseline typical activity."
        if feature == "orig_balance_diff" and shap_val > 0:
            return f"Substantial discrepancy in origin balance adjustment (${value:,.2f})."
        if feature == "amount_to_oldbalance_orig" and value >= 0.9:
            return "Transaction value represents almost 100% of the entire sender account balance."
        if shap_val < 0:
            return f"Feature value ({value:,.2f}) aligns with legitimate historical transaction behaviors."
        return f"{FEATURE_DESCRIPTIONS.get(feature, feature)} contributed {abs(shap_val):.4f} towards fraud likelihood."
