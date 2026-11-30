"""
FastAPI Main Application Entry Point.
Configures CORS, registers API routers, initializes database schema,
and seeds initial administrative credentials and baseline transactions.
"""

import os
import sys

# Ensure project root is in sys.path
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from backend.app.core.config import settings
from backend.app.core.security import get_password_hash
from backend.app.database.session import Base, engine, SessionLocal
from backend.app.models.models import User, Transaction, Prediction, FraudAlert
from backend.app.routes import auth, transactions, analytics, ml, admin, simulation
from ml.predict import FraudPredictor

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


def init_database_and_seed():
    """
    Initializes database tables and seeds demo accounts and transactions.
    """
    logger.info("Initializing database tables...")
    Base.metadata.create_all(bind=engine)

    db: Session = SessionLocal()
    try:
        # 1. Seed Default Admin & Analyst Users
        if db.query(User).count() == 0:
            logger.info("Seeding initial admin and analyst accounts...")
            admin_user = User(
                username="admin",
                email="admin@fraudguard.financial",
                full_name="Chief Risk Officer",
                role="admin",
                hashed_password=get_password_hash("Admin@123456"),
                is_active=True
            )
            analyst_user = User(
                username="analyst",
                email="analyst@fraudguard.financial",
                full_name="Lead Fraud Analyst",
                role="analyst",
                hashed_password=get_password_hash("Analyst@123456"),
                is_active=True
            )
            db.add_all([admin_user, analyst_user])
            db.commit()
            logger.info("Created accounts: 'admin' (Admin@123456) and 'analyst' (Analyst@123456)")

        # 2. Seed Baseline Transactions from Processed / Raw if empty
        if db.query(Transaction).count() == 0:
            logger.info("Seeding initial transactions for demonstration dashboard...")
            predictor = FraudPredictor()
            raw_path = os.path.join(PROJECT_ROOT, "dataset", "raw", "raw_transactions.csv")
            if os.path.exists(raw_path):
                import pandas as pd
                df_raw = pd.read_csv(raw_path)
                # Sample 15 fraud and 35 legitimate transactions
                frauds = df_raw[df_raw["isFraud"] == 1].head(15)
                legits = df_raw[df_raw["isFraud"] == 0].head(35)
                seed_df = pd.concat([frauds, legits]).sample(frac=1.0, random_state=42)

                for _, r in seed_df.iterrows():
                    pred_res = predictor.predict_transaction({
                        "step": int(r["step"]),
                        "type": str(r["type"]),
                        "amount": float(r["amount"]),
                        "nameOrig": str(r["nameOrig"]),
                        "oldbalanceOrg": float(r["oldbalanceOrg"]),
                        "newbalanceOrig": float(r["newbalanceOrig"]),
                        "nameDest": str(r["nameDest"]),
                        "oldbalanceDest": float(r["oldbalanceDest"]),
                        "newbalanceDest": float(r["newbalanceDest"]),
                    })

                    t = Transaction(
                        step=int(r["step"]),
                        type=str(r["type"]),
                        amount=float(r["amount"]),
                        name_orig=str(r["nameOrig"]),
                        oldbalance_org=float(r["oldbalanceOrg"]),
                        newbalance_orig=float(r["newbalanceOrig"]),
                        name_dest=str(r["nameDest"]),
                        oldbalance_dest=float(r["oldbalanceDest"]),
                        newbalance_dest=float(r["newbalanceDest"]),
                        is_simulated=False,
                    )
                    db.add(t)
                    db.flush()

                    p = Prediction(
                        transaction_id=t.id,
                        is_fraud=pred_res["is_fraud"],
                        fraud_probability=pred_res["fraud_probability"],
                        risk_score=pred_res["risk_score"],
                        risk_category=pred_res["risk_category"],
                        decision_threshold=pred_res["decision_threshold"],
                        model_version=pred_res["model_version"],
                        summary_rationale=pred_res["summary_rationale"],
                        shap_features=pred_res["top_contributing_features"],
                    )
                    db.add(p)

                    if pred_res["risk_score"] > 30:
                        alert = FraudAlert(
                            transaction_id=t.id,
                            risk_score=pred_res["risk_score"],
                            risk_category=pred_res["risk_category"],
                            status="PENDING",
                            notes=pred_res["summary_rationale"],
                        )
                        db.add(alert)

                db.commit()
                logger.info("Successfully seeded 50 historical transactions with predictions & alerts.")
    except Exception as e:
        logger.error(f"Error during database initialization: {e}")
        db.rollback()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_database_and_seed()
    yield

# Also initialize immediately on module load so tables exist for test clients
try:
    init_database_and_seed()
except Exception as e:
    logger.error(f"Error during immediate init: {e}")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Production-grade Machine Learning Powered Fraud Detection REST API with SHAP Explainability",
    lifespan=lifespan,
)

# Cross-Origin Resource Sharing (CORS) Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Sub-Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(transactions.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)
app.include_router(ml.router, prefix=settings.API_V1_STR)
app.include_router(admin.router, prefix=settings.API_V1_STR)
app.include_router(simulation.router, prefix=settings.API_V1_STR)


@app.get("/", tags=["Health"])
def root_endpoint():
    return {
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "OPERATIONAL",
        "docs_url": "/docs",
        "api_v1_prefix": settings.API_V1_STR,
    }


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "HEALTHY", "engine": engine.dialect.name}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
