"""
SQLAlchemy Database Models for Online Transaction Fraud Detection.
"""

from datetime import datetime, timezone
import uuid
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from backend.app.database.session import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(100), nullable=True)
    role = Column(String(20), default="analyst", nullable=False)  # "admin" or "analyst"
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    transactions = relationship("Transaction", back_populates="user")
    reviewed_alerts = relationship("FraudAlert", back_populates="reviewer")


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(64), unique=True, index=True, default=lambda: f"TXN-{uuid.uuid4().hex[:10].upper()}", nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    step = Column(Integer, nullable=False, default=1)
    type = Column(String(20), nullable=False)
    amount = Column(Float, nullable=False)
    name_orig = Column(String(50), nullable=False)
    oldbalance_org = Column(Float, nullable=False)
    newbalance_orig = Column(Float, nullable=False)
    name_dest = Column(String(50), nullable=False)
    oldbalance_dest = Column(Float, nullable=False)
    newbalance_dest = Column(Float, nullable=False)
    is_simulated = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    user = relationship("User", back_populates="transactions")
    prediction = relationship("Prediction", back_populates="transaction", uselist=False, cascade="all, delete-orphan")
    alert = relationship("FraudAlert", back_populates="transaction", uselist=False, cascade="all, delete-orphan")


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(Integer, ForeignKey("transactions.id", ondelete="CASCADE"), unique=True, nullable=False)
    is_fraud = Column(Boolean, nullable=False)
    fraud_probability = Column(Float, nullable=False)
    risk_score = Column(Integer, nullable=False)
    risk_category = Column(String(20), nullable=False)  # "Low Risk", "Medium Risk", "High Risk"
    decision_threshold = Column(Float, nullable=False)
    model_version = Column(String(50), nullable=False)
    summary_rationale = Column(Text, nullable=True)
    shap_features = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    transaction = relationship("Transaction", back_populates="prediction")


class FraudAlert(Base):
    __tablename__ = "fraud_alerts"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(Integer, ForeignKey("transactions.id", ondelete="CASCADE"), unique=True, nullable=False)
    risk_score = Column(Integer, nullable=False)
    risk_category = Column(String(20), nullable=False)
    status = Column(String(30), default="PENDING", nullable=False)  # PENDING, UNDER_REVIEW, CONFIRMED_FRAUD, DISMISSED
    notes = Column(Text, nullable=True)
    reviewer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    transaction = relationship("Transaction", back_populates="alert")
    reviewer = relationship("User", back_populates="reviewed_alerts")


class ModelMetadataModel(Base):
    __tablename__ = "model_metadata"

    id = Column(Integer, primary_key=True, index=True)
    algorithm_name = Column(String(50), nullable=False)
    training_date = Column(String(50), nullable=False)
    dataset_version = Column(String(50), nullable=False)
    optimal_threshold = Column(Float, nullable=False)
    metrics = Column(JSON, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(100), nullable=False)
    details = Column(JSON, nullable=True)
    ip_address = Column(String(50), nullable=True)
    timestamp = Column(DateTime, default=utcnow, nullable=False)
