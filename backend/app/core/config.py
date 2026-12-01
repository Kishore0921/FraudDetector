"""
Application Configuration Settings.
"""

import os
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "FRAUDGUARD"
    VERSION: str = "2.0.0"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "financial-fraud-detection-super-secure-key-2026-xyz-0987"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # Academic Single-User Local Demo Mode
    # WARNING: Set DEMO_SINGLE_USER_MODE=false and enforce authentication/HTTPS before public deployment.
    DEMO_SINGLE_USER_MODE: bool = True

    # Hugging Face Access Token (Optional for public datasets)
    HF_TOKEN: str = ""

    # Database Configuration (PostgreSQL default with automatic SQLite fallback)
    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/fraud_detection"
    SQLITE_FALLBACK_URL: str = "sqlite:///./fraud_detection.db"

    # Risk Scoring Configuration
    RISK_LOW_THRESHOLD: int = 30
    RISK_HIGH_THRESHOLD: int = 70

    # Optional External Inference Enrichment
    ENABLE_EXTERNAL_ENRICHMENT: bool = False
    EXCHANGE_RATE_API_KEY: str = ""

    model_config = SettingsConfigDict(
        case_sensitive=True,
        extra="ignore",
        env_file=".env",
        env_file_encoding="utf-8"
    )


settings = Settings()
