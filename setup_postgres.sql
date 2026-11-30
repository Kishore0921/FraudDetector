-- PostgreSQL Database Initialization Script for Online Transaction Fraud Detection System

-- 1. Create Database if not exists
CREATE DATABASE fraud_detection;

-- Connect to fraud_detection database
\c fraud_detection;

-- 2. Create Users Table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    role VARCHAR(20) NOT NULL DEFAULT 'analyst',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 3. Create Transactions Table
CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    transaction_id VARCHAR(64) UNIQUE NOT NULL,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    step INTEGER NOT NULL DEFAULT 1,
    type VARCHAR(20) NOT NULL,
    amount DOUBLE PRECISION NOT NULL,
    name_orig VARCHAR(50) NOT NULL,
    oldbalance_org DOUBLE PRECISION NOT NULL,
    newbalance_orig DOUBLE PRECISION NOT NULL,
    name_dest VARCHAR(50) NOT NULL,
    oldbalance_dest DOUBLE PRECISION NOT NULL,
    newbalance_dest DOUBLE PRECISION NOT NULL,
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_txns_transaction_id ON transactions(transaction_id);
CREATE INDEX IF NOT EXISTS idx_txns_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_txns_step ON transactions(step);
CREATE INDEX IF NOT EXISTS idx_txns_name_orig ON transactions(name_orig);
CREATE INDEX IF NOT EXISTS idx_txns_name_dest ON transactions(name_dest);

-- 4. Create Predictions Table
CREATE TABLE IF NOT EXISTS predictions (
    id SERIAL PRIMARY KEY,
    transaction_id INTEGER UNIQUE NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    is_fraud BOOLEAN NOT NULL,
    fraud_probability DOUBLE PRECISION NOT NULL,
    risk_score INTEGER NOT NULL,
    risk_category VARCHAR(20) NOT NULL,
    decision_threshold DOUBLE PRECISION NOT NULL,
    model_version VARCHAR(50) NOT NULL,
    summary_rationale TEXT,
    shap_features JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_predictions_is_fraud ON predictions(is_fraud);
CREATE INDEX IF NOT EXISTS idx_predictions_risk_category ON predictions(risk_category);
CREATE INDEX IF NOT EXISTS idx_predictions_risk_score ON predictions(risk_score);

-- 5. Create Fraud Alerts Table
CREATE TABLE IF NOT EXISTS fraud_alerts (
    id SERIAL PRIMARY KEY,
    transaction_id INTEGER UNIQUE NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    risk_score INTEGER NOT NULL,
    risk_category VARCHAR(20) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    notes TEXT,
    reviewer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_fraud_alerts_status ON fraud_alerts(status);

-- 6. Create Model Metadata Table
CREATE TABLE IF NOT EXISTS model_metadata (
    id SERIAL PRIMARY KEY,
    algorithm_name VARCHAR(50) NOT NULL,
    training_date VARCHAR(50) NOT NULL,
    dataset_version VARCHAR(50) NOT NULL,
    optimal_threshold DOUBLE PRECISION NOT NULL,
    metrics JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Create Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    details JSONB,
    ip_address VARCHAR(50),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
