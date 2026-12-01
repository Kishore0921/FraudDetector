"""
Integration Tests for FastAPI Backend Endpoints,
Authentication, Transaction Ingestion, Prediction, Analytics, and Admin Routes.
"""

import os
import sys
import pytest
from httpx import ASGITransport, AsyncClient

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from backend.app.main import app


@pytest.mark.asyncio
async def test_health_check_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "HEALTHY"


@pytest.mark.asyncio
async def test_auth_login_seeded_admin():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post("/api/v1/auth/login", json={
            "username": "admin",
            "password": "Admin@123456"
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["role"] == "admin"


@pytest.mark.asyncio
async def test_auth_invalid_credentials():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post("/api/v1/auth/login", json={
            "username": "admin",
            "password": "WrongPassword999!"
        })
        assert response.status_code == 401


@pytest.mark.asyncio
async def test_ml_comparison_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get("/api/v1/ml/comparison")
        assert response.status_code == 200
        data = response.json()
        assert "selected_algorithm" in data
        assert len(data["models"]) >= 5


@pytest.mark.asyncio
async def test_analytics_summary_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get("/api/v1/analytics/summary")
        assert response.status_code == 200
        data = response.json()
        assert "total_transactions" in data
        assert "fraudulent_transactions" in data
        assert "legitimate_transactions" in data


@pytest.mark.asyncio
async def test_transaction_predict_live_inference():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        # 1. Legitimate payment
        legit_payload = {
            "step": 1,
            "type": "PAYMENT",
            "amount": 5420.50,
            "name_orig": "C998877665",
            "oldbalance_org": 80000.0,
            "newbalance_orig": 74579.50,
            "name_dest": "M112233445",
            "oldbalance_dest": 0.0,
            "newbalance_dest": 0.0,
        }
        res_legit = await ac.post("/api/v1/transactions/predict", json=legit_payload)
        assert res_legit.status_code == 201
        data_legit = res_legit.json()
        assert data_legit["prediction"]["is_fraud"] is False
        assert data_legit["prediction"]["risk_score"] <= 30

        # 2. Fraudulent transfer drain
        fraud_payload = {
            "step": 2,
            "type": "TRANSFER",
            "amount": 250000.0,
            "name_orig": "C445566778",
            "oldbalance_org": 250000.0,
            "newbalance_orig": 0.0,
            "name_dest": "C990011223",
            "oldbalance_dest": 0.0,
            "newbalance_dest": 0.0,
        }
        res_fraud = await ac.post("/api/v1/transactions/predict", json=fraud_payload)
        assert res_fraud.status_code == 201
        data_fraud = res_fraud.json()
        assert data_fraud["prediction"]["is_fraud"] is True
        assert data_fraud["prediction"]["risk_score"] > 70


@pytest.mark.asyncio
async def test_transaction_list_and_search():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get("/api/v1/transactions/?limit=10")
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0


@pytest.mark.asyncio
async def test_simulation_run_batch():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post("/api/v1/simulation/run", json={
            "num_transactions": 5,
            "include_fraud": True
        })
        assert response.status_code == 200
        data = response.json()
        assert len(data) == 5
        assert all(t["is_simulated"] is True for t in data)


@pytest.mark.asyncio
async def test_ml_multi_model_compare_predict():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        fraud_payload = {
            "step": 2,
            "type": "TRANSFER",
            "amount": 250000.0,
            "name_orig": "C445566778",
            "oldbalance_org": 250000.0,
            "newbalance_orig": 0.0,
            "name_dest": "C990011223",
            "oldbalance_dest": 0.0,
            "newbalance_dest": 0.0,
        }
        res = await ac.post("/api/v1/ml/compare-predict", json=fraud_payload)
        assert res.status_code == 200
        data = res.json()
        assert "primary_prediction" in data
        assert "multi_model_predictions" in data
        assert "consensus" in data
        assert len(data["multi_model_predictions"]) >= 5


@pytest.mark.asyncio
async def test_analytics_monitoring_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        res = await ac.get("/api/v1/analytics/monitoring")
        assert res.status_code == 200
        data = res.json()
        assert "total_predictions" in data
        assert "model_version" in data
        assert "drift_alerts" in data


@pytest.mark.asyncio
async def test_analytics_dataset_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        res = await ac.get("/api/v1/analytics/dataset")
        assert res.status_code == 200
        data = res.json()
        assert data["dataset_id"] == "theman10/paysim"
        assert data["summary"]["total_transactions"] >= 500000
        assert data["summary"]["fraudulent_transactions"] == 8213
        assert len(data["type_distribution"]) == 5
        assert len(data["temporal_trends"]) > 0
        assert len(data["amount_distribution"]) == 6


@pytest.mark.asyncio
async def test_analytics_by_type_and_trends():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        r_type = await ac.get("/api/v1/analytics/by-type")
        assert r_type.status_code == 200
        assert isinstance(r_type.json(), list)

        r_trends = await ac.get("/api/v1/analytics/trends")
        assert r_trends.status_code == 200
        assert isinstance(r_trends.json(), list)


@pytest.mark.asyncio
async def test_system_management_stats_and_alerts():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        r_stats = await ac.get("/api/v1/admin/system-stats")
        assert r_stats.status_code == 200
        stats = r_stats.json()
        assert stats["status"] == "HEALTHY"
        assert "security_notice" in stats
        assert "model_info" in stats
        assert "dataset_info" in stats

        r_alerts = await ac.get("/api/v1/admin/alerts")
        assert r_alerts.status_code == 200
        alerts = r_alerts.json()
        assert isinstance(alerts, list)
        if len(alerts) > 0:
            alert_id = alerts[0]["id"]
            r_upd = await ac.patch(f"/api/v1/admin/alerts/{alert_id}", json={
                "status": "UNDER_REVIEW",
                "notes": "Verified via automated test"
            })
            assert r_upd.status_code == 200
            assert r_upd.json()["new_status"] == "UNDER_REVIEW"
