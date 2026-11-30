"""
Pydantic Schemas for Request Validation and Response Serialization.
Includes advanced ML evaluation metrics, multi-model consensus, and monitoring schemas.
"""

from datetime import datetime
from typing import Optional, List, Dict, Any, Union
from pydantic import BaseModel, EmailStr, Field, ConfigDict


# ------------------- AUTH SCHEMAS ------------------- #
class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    full_name: Optional[str] = None
    role: Optional[str] = "analyst"


class UserCreate(UserBase):
    password: str = Field(..., min_length=6)


class UserLogin(BaseModel):
    username: str
    password: str


class UserOut(UserBase):
    id: int
    is_active: bool
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class TokenData(BaseModel):
    sub: Optional[str] = None


# ------------------- TRANSACTION SCHEMAS ------------------- #
class TransactionCreate(BaseModel):
    step: int = Field(default=1, ge=1, description="Simulation step / hour")
    type: str = Field(..., description="CASH_OUT, PAYMENT, CASH_IN, TRANSFER, DEBIT")
    amount: float = Field(..., gt=0.0, description="Monetary transaction amount")
    name_orig: str = Field(..., min_length=1, max_length=50, description="Customer origin identifier (e.g. C1234567)")
    oldbalance_org: float = Field(..., ge=0.0, description="Initial balance of origin account")
    newbalance_orig: float = Field(..., ge=0.0, description="New balance of origin account")
    name_dest: str = Field(..., min_length=1, max_length=50, description="Recipient identifier (e.g. M1234567 or C9876543)")
    oldbalance_dest: float = Field(..., ge=0.0, description="Initial balance of destination account")
    newbalance_dest: float = Field(..., ge=0.0, description="New balance of destination account")


class SHAPFeatureOut(BaseModel):
    feature: str
    display_name: str
    feature_value: float
    shap_value: float
    absolute_impact: float
    impact_direction: str
    explanation: str


class PredictionOut(BaseModel):
    id: Optional[int] = None
    is_fraud: bool
    fraud_probability: float
    risk_score: int
    risk_category: str
    severity: str
    decision_threshold: float
    model_version: str
    selected_algorithm: Optional[str] = None
    recommendation: Optional[str] = None
    summary_rationale: Optional[str] = None
    top_contributing_features: Optional[List[SHAPFeatureOut]] = None
    created_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True, protected_namespaces=())


class TransactionOut(BaseModel):
    id: int
    transaction_id: str
    step: int
    type: str
    amount: float
    name_orig: str
    oldbalance_org: float
    newbalance_orig: float
    name_dest: str
    oldbalance_dest: float
    newbalance_dest: float
    is_simulated: bool
    created_at: datetime
    prediction: Optional[PredictionOut] = None
    model_config = ConfigDict(from_attributes=True)


class TransactionPredictResponse(BaseModel):
    transaction: TransactionOut
    prediction: PredictionOut


# ------------------- MULTI-MODEL PREDICTION SCHEMAS ------------------- #
class AlgorithmPrediction(BaseModel):
    algorithm: str
    probability: float
    threshold: float
    is_fraud: bool


class ConsensusInfo(BaseModel):
    fraud_votes: int
    total_models: int
    agreement_ratio: float
    has_disagreement: bool
    consensus_decision: str


class MultiModelComparisonResponse(BaseModel):
    primary_prediction: PredictionOut
    multi_model_predictions: Dict[str, AlgorithmPrediction]
    consensus: ConsensusInfo


# ------------------- ALERT SCHEMAS ------------------- #
class FraudAlertOut(BaseModel):
    id: int
    transaction_id: int
    transaction_ref: str
    amount: float
    type: str
    risk_score: int
    risk_category: str
    status: str
    notes: Optional[str] = None
    reviewer_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    prediction: Optional[PredictionOut] = None
    model_config = ConfigDict(from_attributes=True)


class AlertUpdate(BaseModel):
    status: str = Field(..., description="PENDING, UNDER_REVIEW, CONFIRMED_FRAUD, DISMISSED")
    notes: Optional[str] = None


# ------------------- ANALYTICS & MONITORING SCHEMAS ------------------- #
class AnalyticsSummary(BaseModel):
    total_transactions: int
    legitimate_transactions: int
    fraudulent_transactions: int
    high_risk_transactions: int
    medium_risk_transactions: int
    low_risk_transactions: int
    fraud_rate_percentage: float
    total_volume_amount: float
    fraud_volume_amount: float


class FraudTrendPoint(BaseModel):
    timestamp_or_step: str
    total: int
    fraud_count: int
    fraud_rate: float


class TypeDistribution(BaseModel):
    type: str
    count: int
    fraud_count: int
    fraud_rate: float


class DataDriftMetric(BaseModel):
    feature_name: str
    baseline_mean: float
    recent_mean: float
    divergence_score: float
    drift_status: str


class MonitoringSummary(BaseModel):
    total_predictions: int
    flagged_fraud_rate: float
    average_risk_score: float
    model_version: str
    drift_alerts: List[DataDriftMetric]
    disagreement_rate: float
    model_config = ConfigDict(protected_namespaces=())


# ------------------- ML METADATA & COMPARISON SCHEMAS ------------------- #
class ModelMetricSet(BaseModel):
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    f2_score: Optional[float] = 0.0
    specificity: Optional[float] = 0.0
    false_positive_rate: Optional[float] = 0.0
    false_negative_rate: Optional[float] = 0.0
    matthews_corrcoef: Optional[float] = 0.0
    roc_auc: float
    pr_auc: float
    threshold: float
    confusion_matrix: Dict[str, int]
    support: Optional[Dict[str, int]] = None


class ModelComparisonItem(BaseModel):
    algorithm: str
    key: str
    optimal_threshold: float
    val_f1: Optional[float] = None
    training_duration_seconds: Optional[float] = None
    test_metrics: ModelMetricSet
    feature_importance: Dict[str, float]


class ModelComparisonResponse(BaseModel):
    selected_algorithm: str
    selected_key: str
    version: str
    dataset_source: str
    training_date: str
    optimal_threshold: float
    test_fraud_cases: Optional[int] = None
    test_legitimate_cases: Optional[int] = None
    models: List[ModelComparisonItem]


class ModelRetrainRequest(BaseModel):
    dataset_id: Optional[str] = "theman10/paysim"
    sample_size: Optional[int] = 500000
    force_download: Optional[bool] = False


class ModelRetrainResponse(BaseModel):
    status: str
    message: str
    version: str
    start_time: str


# ------------------- SIMULATION SCHEMAS ------------------- #
class SimulationRequest(BaseModel):
    num_transactions: int = Field(default=10, ge=1, le=100)
    include_fraud: bool = True
