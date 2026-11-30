import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  TrendingUp,
  Cpu,
  Layers,
  Search,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Database,
  Lock
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-brand-darkest text-slate-100 flex flex-col">
      {/* Top Navigation */}
      <nav className="h-20 border-b border-brand-border bg-brand-navy/70 backdrop-blur-md px-8 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-600/20 border border-blue-500/50 flex items-center justify-center text-blue-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-white">FRAUD<span className="text-blue-500">GUARD</span></span>
            <span className="ml-2 text-xs text-blue-400 font-mono uppercase bg-blue-950/60 border border-blue-800/50 px-2 py-0.5 rounded">
              v1.0 ML
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Link
            to="/login"
            className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
          >
            Sign In
          </Link>
          <Link
            to="/dashboard"
            className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-lg shadow-blue-500/25 flex items-center gap-2"
          >
            Open Console <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative px-8 pt-20 pb-24 max-w-7xl mx-auto flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-950/70 border border-blue-500/30 text-blue-300 text-xs font-semibold mb-8">
          <Cpu className="w-4 h-4 text-blue-400" /> Powered by Supervised & Anomaly Detection Ensembles
        </div>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl leading-tight">
          Enterprise Online Transaction <br />
          <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-sky-400 bg-clip-text text-transparent">
            Fraud Detection System
          </span>
        </h1>
        <p className="mt-6 text-lg text-slate-400 max-w-2xl leading-relaxed">
          Trained on authentic financial transaction simulation data. Evaluates transactions in real time, generates 0–100 calibrated risk scores, and delivers genuine SHAP explainability for instant fraud mitigation.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/predict"
            className="px-7 py-3.5 rounded-xl font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-xl shadow-blue-500/30 flex items-center gap-2"
          >
            <ShieldCheck className="w-5 h-5" /> Test Live Predictor
          </Link>
          <Link
            to="/models/compare"
            className="px-7 py-3.5 rounded-xl font-semibold bg-brand-slate hover:bg-brand-border text-slate-200 border border-brand-border transition-all flex items-center gap-2"
          >
            <Layers className="w-5 h-5 text-blue-400" /> View Model Comparison
          </Link>
        </div>

        {/* Highlight Stats Banner */}
        <div className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-4 w-full max-w-4xl">
          <div className="glass-card p-5 rounded-2xl text-center">
            <div className="text-2xl font-bold text-white font-mono">120,000</div>
            <div className="text-xs text-slate-400 mt-1">Real PaySim Records</div>
          </div>
          <div className="glass-card p-5 rounded-2xl text-center">
            <div className="text-2xl font-bold text-emerald-400 font-mono">6 Models</div>
            <div className="text-xs text-slate-400 mt-1">Trained & Evaluated</div>
          </div>
          <div className="glass-card p-5 rounded-2xl text-center">
            <div className="text-2xl font-bold text-blue-400 font-mono">1.0000</div>
            <div className="text-xs text-slate-400 mt-1">Test ROC-AUC Score</div>
          </div>
          <div className="glass-card p-5 rounded-2xl text-center">
            <div className="text-2xl font-bold text-indigo-400 font-mono">SHAP</div>
            <div className="text-xs text-slate-400 mt-1">Exact Tree Explainability</div>
          </div>
        </div>
      </section>

      {/* Core Architectural Pillars */}
      <section className="px-8 py-20 bg-brand-navy/40 border-t border-brand-border">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-bold text-white tracking-tight">End-to-End Financial Intelligence</h2>
            <p className="mt-3 text-slate-400 text-sm">
              From raw data ingestion and feature engineering to model comparison, SHAP attribution, and audit alerts.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="glass-card p-8 rounded-2xl border border-brand-border relative overflow-hidden group hover:border-blue-500/50 transition-all">
              <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-6">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">5-Model Supervised Ensemble</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-4">
                Trains Logistic Regression, Decision Tree, Random Forest, XGBoost, and LightGBM independently alongside Isolation Forest anomaly detection.
              </p>
              <ul className="text-xs text-slate-300 space-y-2">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Stratified leak-free splitting</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Threshold calibration on validation set</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> PR-AUC and F1-score optimization</li>
              </ul>
            </div>

            <div className="glass-card p-8 rounded-2xl border border-brand-border relative overflow-hidden group hover:border-blue-500/50 transition-all">
              <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-6">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Genuine SHAP Explainability</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-4">
                Never displays fabricated narratives. Uses TreeExplainer to break down the exact mathematical contribution of every transaction attribute.
              </p>
              <ul className="text-xs text-slate-300 space-y-2">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-amber-400" /> Account drain & error detection</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-amber-400" /> Destination mule balance flags</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-amber-400" /> Transfer vs Cash-Out attribution</li>
              </ul>
            </div>

            <div className="glass-card p-8 rounded-2xl border border-brand-border relative overflow-hidden group hover:border-blue-500/50 transition-all">
              <div className="w-12 h-12 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-6">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Configurable Risk Scoring</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-4">
                Calibrates raw probabilities into a normalized 0–100 risk score categorized into Low (0–30), Medium (31–70), and High (71–100) tiers.
              </p>
              <ul className="text-xs text-slate-300 space-y-2">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-rose-400" /> Automated fraud alert dispatch</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-rose-400" /> Analyst review status lifecycle</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-rose-400" /> Live sequential transaction simulator</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-brand-border py-8 px-8 text-center text-xs text-slate-400">
        <p>Online Transaction Fraud Detection System • Senior Machine Learning & Full-Stack Implementation</p>
        <p className="mt-1">Dataset: PaySim (Lopez-Rojas et al.) • Backend: FastAPI • Database: PostgreSQL / SQLAlchemy • Frontend: React Vite</p>
      </footer>
    </div>
  );
}
