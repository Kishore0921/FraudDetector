"""
Risk Scoring Module for Online Transaction Fraud Detection.
Converts model fraud probabilities into intuitive 0-100 risk scores
and customizable risk tiers (Low, Medium, High).
"""

from typing import Dict, Any, Optional


class RiskScoringService:
    def __init__(
        self,
        low_threshold: int = 30,
        high_threshold: int = 70,
        decision_threshold: float = 0.5
    ):
        self.low_threshold = low_threshold
        self.high_threshold = high_threshold
        self.decision_threshold = decision_threshold

    def calculate_risk(self, fraud_probability: float, custom_decision_threshold: Optional[float] = None) -> Dict[str, Any]:
        """
        Maps probability to risk score (0-100) and risk category.
        """
        prob = max(0.0, min(1.0, float(fraud_probability)))
        risk_score = int(round(prob * 100))

        if risk_score <= self.low_threshold:
            category = "Low Risk"
            recommendation = "Approved. Transaction exhibits legitimate behavioral patterns."
            severity = "low"
        elif risk_score <= self.high_threshold:
            category = "Medium Risk"
            recommendation = "Review Recommended. Suspicious balance or transaction traits detected."
            severity = "medium"
        else:
            category = "High Risk"
            recommendation = "Flagged / Block Recommended. Significant fraud indicators detected."
            severity = "high"

        effective_threshold = custom_decision_threshold if custom_decision_threshold is not None else self.decision_threshold
        is_flagged = bool(prob >= effective_threshold)

        return {
            "fraud_probability": round(prob, 4),
            "risk_score": risk_score,
            "risk_category": category,
            "severity": severity,
            "is_flagged": is_flagged,
            "decision_threshold": round(effective_threshold, 4),
            "recommendation": recommendation,
        }
