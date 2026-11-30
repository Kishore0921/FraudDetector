import React, { useState, useEffect } from 'react';
import {
  Activity,
  Layers,
  Award,
  CheckCircle2,
  TrendingUp,
  Cpu,
  BarChart3,
  RefreshCw,
  Info
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';
import { mlAPI } from '../services/api';

export default function ModelEvaluationPage() {
  const [metadata, setMetadata] = useState(null);
  const [features, setFeatures] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchEvalData = async () => {
    setLoading(true);
    try {
      const [metaRes, featRes] = await Promise.all([
        mlAPI.getMetadata(),
        mlAPI.getFeatures(),
      ]);
      setMetadata(metaRes.data);
      setFeatures(featRes.data.slice(0, 10)); // Top 10 features
    } catch (err) {
      console.error('Failed to load evaluation data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvalData();
  }, []);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Model Evaluation & Feature Attribution</h1>
          <p className="text-xs text-slate-400 mt-1">
            Production model architecture, feature importance hierarchy, and statistical evaluation
          </p>
        </div>
        <button
          onClick={fetchEvalData}
          disabled={loading}
          className="px-3.5 py-2 rounded-lg bg-brand-slate hover:bg-brand-border border border-brand-border text-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} /> Refresh Telemetry
        </button>
      </div>

      {/* Production Metadata Overview Card */}
      {metadata && (
        <div className="glass-card p-6 sm:p-8 rounded-2xl border border-brand-border space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-brand-border">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                <Cpu className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs text-blue-400 uppercase font-semibold tracking-wider">Active Production Model</span>
                <h2 className="text-2xl font-bold text-white mt-0.5">{metadata.selected_algorithm}</h2>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="px-3 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                PR-AUC: {metadata.evaluation_metrics.pr_auc.toFixed(4)}
              </span>
              <span className="px-3 py-1 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 font-semibold">
                ROC-AUC: {metadata.evaluation_metrics.roc_auc.toFixed(4)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-brand-darkest/60 border border-brand-border">
              <span className="text-slate-400">Optimal Threshold:</span>
              <div className="font-mono text-base font-bold text-white mt-1">
                {metadata.optimal_threshold.toFixed(4)}
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Calibrated on Validation Set</p>
            </div>

            <div className="p-4 rounded-xl bg-brand-darkest/60 border border-brand-border">
              <span className="text-slate-400">Test Recall (Sensitivity):</span>
              <div className="font-mono text-base font-bold text-emerald-400 mt-1">
                {(metadata.evaluation_metrics.recall * 100).toFixed(2)}%
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Fraud Detection Capture</p>
            </div>

            <div className="p-4 rounded-xl bg-brand-darkest/60 border border-brand-border">
              <span className="text-slate-400">Test Precision (PPV):</span>
              <div className="font-mono text-base font-bold text-amber-400 mt-1">
                {(metadata.evaluation_metrics.precision * 100).toFixed(2)}%
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">False Alarm Suppression</p>
            </div>

            <div className="p-4 rounded-xl bg-brand-darkest/60 border border-brand-border">
              <span className="text-slate-400">Features Ingested:</span>
              <div className="font-mono text-base font-bold text-blue-400 mt-1">
                {metadata.feature_count} Engineered Attributes
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">Domain-Engineered Dynamics</p>
            </div>
          </div>
        </div>
      )}

      {/* Feature Importance Bar Chart */}
      <div className="glass-card p-6 sm:p-8 rounded-2xl border border-brand-border">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-white">Top 10 Feature Importance Distribution</h2>
            <p className="text-xs text-slate-400 mt-0.5">Gini-gain / variance reduction feature importance scores from the ensemble</p>
          </div>
        </div>

        <div className="h-80 w-full">
          {features.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={features}
                layout="vertical"
                margin={{ top: 10, right: 20, left: 50, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2e4f" />
                <XAxis type="number" stroke="#64748b" fontSize={11} />
                <YAxis dataKey="feature" type="category" stroke="#64748b" fontSize={11} width={130} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e2e4f', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="importance" name="Relative Importance" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">Loading features...</div>
          )}
        </div>
      </div>

      {/* Methodological Principles */}
      <div className="glass-card p-6 rounded-2xl border border-brand-border space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Info className="w-4 h-4 text-blue-400" /> Methodological Rigor & Data Leakage Prevention
        </h3>
        <div className="grid md:grid-cols-3 gap-4 text-xs text-slate-300">
          <div className="p-4 rounded-xl bg-brand-darkest/60 border border-brand-border space-y-1">
            <div className="font-semibold text-white">Leak-Free Scaler Fitting</div>
            <p className="text-slate-400 leading-relaxed">
              RobustScaler fitted strictly on training data (70%), then frozen and applied to validation and test splits to prevent statistical lookahead bias.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-brand-darkest/60 border border-brand-border space-y-1">
            <div className="font-semibold text-white">Threshold Calibration</div>
            <p className="text-slate-400 leading-relaxed">
              Precision-Recall curve scanned across validation set to calibrate optimal operational decision thresholds before testing on untouched test data.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-brand-darkest/60 border border-brand-border space-y-1">
            <div className="font-semibold text-white">Authentic TreeExplainer SHAP</div>
            <p className="text-slate-400 leading-relaxed">
              Exact non-linear game-theoretic attribution computed on every prediction without sampling approximations.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
