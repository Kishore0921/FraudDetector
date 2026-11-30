import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  Info,
  CheckCircle2,
  RefreshCw,
  HelpCircle,
  TrendingUp,
  TrendingDown,
  GitCompare,
  Layers
} from 'lucide-react';
import { transactionsAPI, simulationAPI, mlAPI } from '../services/api';

export default function PredictionPage() {
  const [formData, setFormData] = useState({
    step: 1,
    type: 'TRANSFER',
    amount: 181.0,
    name_orig: 'C1305486145',
    oldbalance_org: 181.0,
    newbalance_orig: 0.0,
    name_dest: 'C553264065',
    oldbalance_dest: 0.0,
    newbalance_dest: 0.0,
  });

  const [samplePresets, setSamplePresets] = useState(null);
  const [predictionResult, setPredictionResult] = useState(null);
  const [multiModelResult, setMultiModelResult] = useState(null);
  const [showMultiModel, setShowMultiModel] = useState(false);
  const [loading, setLoading] = useState(false);
  const [multiLoading, setMultiLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch sample presets
  useEffect(() => {
    simulationAPI.getSampleInputs()
      .then((res) => setSamplePresets(res.data))
      .catch((err) => console.error('Failed to load sample presets', err));
  }, []);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? '' : parseFloat(value)) : value,
    }));
  };

  const handleApplyPreset = (preset) => {
    setFormData({
      step: preset.step,
      type: preset.type,
      amount: preset.amount,
      name_orig: preset.name_orig,
      oldbalance_org: preset.oldbalance_org,
      newbalance_orig: preset.newbalance_orig,
      name_dest: preset.name_dest,
      oldbalance_dest: preset.oldbalance_dest,
      newbalance_dest: preset.newbalance_dest,
    });
    setPredictionResult(null);
    setMultiModelResult(null);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await transactionsAPI.predict(formData);
      setPredictionResult(res.data.prediction);
      // Auto run multi-model if enabled
      if (showMultiModel) {
        handleCompareMultiModel();
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Inference evaluation failed. Verify inputs.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompareMultiModel = async () => {
    setMultiLoading(true);
    try {
      const res = await mlAPI.comparePredict(formData);
      setMultiModelResult(res.data);
      setShowMultiModel(true);
    } catch (err) {
      console.error('Multi-model inference error:', err);
    } finally {
      setMultiLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Live Transaction Risk Evaluation</h1>
        <p className="text-xs text-slate-400 mt-1">
          Submit online financial transactions to the trained Machine Learning pipeline for real-time risk scoring, SHAP explainability, and multi-model consensus.
        </p>
      </div>

      {/* Preset Quick Fill Bar */}
      {samplePresets && (
        <div className="glass-card p-4 rounded-xl border border-brand-border">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            Quick-Load Authentic PaySim Benchmark Scenarios
          </div>
          <div className="flex flex-wrap gap-2">
            {samplePresets.fraudulent_samples?.map((s, idx) => (
              <button
                key={`fraud-${idx}`}
                type="button"
                onClick={() => handleApplyPreset(s)}
                className="text-xs px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 transition-all font-mono flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldAlert className="w-3 h-3" />
                Fraud Drain (${s.amount.toLocaleString()} {s.type})
              </button>
            ))}
            {samplePresets.legitimate_samples?.map((s, idx) => (
              <button
                key={`legit-${idx}`}
                type="button"
                onClick={() => handleApplyPreset(s)}
                className="text-xs px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 transition-all font-mono flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-3 h-3" />
                Legit Txn (${s.amount.toLocaleString()} {s.type})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Grid: Form Left, Prediction Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Column */}
        <div className="lg:col-span-6 glass-card p-6 rounded-2xl border border-brand-border">
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider mb-4 pb-3 border-b border-brand-border flex items-center justify-between">
            <span>Transaction Parameters</span>
            <span className="text-xs text-slate-400 font-normal">Features passed to Scaler</span>
          </h2>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Simulation Step (Hour 1-744)
                </label>
                <input
                  type="number"
                  name="step"
                  min="1"
                  max="1000"
                  value={formData.step}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 rounded-lg bg-brand-darkest/80 border border-brand-border text-white text-xs focus:ring-1 focus:ring-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Transaction Type
                </label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  className="w-full px-3 py-2 rounded-lg bg-brand-darkest/80 border border-brand-border text-white text-xs focus:ring-1 focus:ring-blue-500 font-mono"
                >
                  <option value="TRANSFER">TRANSFER (High Risk)</option>
                  <option value="CASH_OUT">CASH_OUT (High Risk)</option>
                  <option value="PAYMENT">PAYMENT</option>
                  <option value="CASH_IN">CASH_IN</option>
                  <option value="DEBIT">DEBIT</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Monetary Amount
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-slate-400 text-xs font-mono">$</span>
                <input
                  type="number"
                  step="0.01"
                  name="amount"
                  value={formData.amount}
                  onChange={handleChange}
                  required
                  className="w-full pl-7 pr-3 py-2 rounded-lg bg-brand-darkest/80 border border-brand-border text-white text-xs focus:ring-1 focus:ring-blue-500 font-mono font-bold"
                />
              </div>
            </div>

            {/* Origin Sender Account Section */}
            <div className="p-3.5 rounded-xl bg-brand-darkest/50 border border-brand-border space-y-3">
              <span className="text-[11px] font-semibold text-blue-400 uppercase tracking-wider block">
                Origin / Sender Account Mechanics
              </span>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Origin Identifier (Customer)</label>
                <input
                  type="text"
                  name="name_orig"
                  value={formData.name_orig}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-1.5 rounded-lg bg-brand-darkest border border-brand-border text-white text-xs font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Sender Old Balance</label>
                  <input
                    type="number"
                    step="0.01"
                    name="oldbalance_org"
                    value={formData.oldbalance_org}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-1.5 rounded-lg bg-brand-darkest border border-brand-border text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Sender New Balance</label>
                  <input
                    type="number"
                    step="0.01"
                    name="newbalance_orig"
                    value={formData.newbalance_orig}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-1.5 rounded-lg bg-brand-darkest border border-brand-border text-white text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Destination Recipient Account Section */}
            <div className="p-3.5 rounded-xl bg-brand-darkest/50 border border-brand-border space-y-3">
              <span className="text-[11px] font-semibold text-indigo-400 uppercase tracking-wider block">
                Destination / Recipient Account Mechanics
              </span>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Destination Identifier (Merchant / Customer)</label>
                <input
                  type="text"
                  name="name_dest"
                  value={formData.name_dest}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-1.5 rounded-lg bg-brand-darkest border border-brand-border text-white text-xs font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Recipient Old Balance</label>
                  <input
                    type="number"
                    step="0.01"
                    name="oldbalance_dest"
                    value={formData.oldbalance_dest}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-1.5 rounded-lg bg-brand-darkest border border-brand-border text-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Recipient New Balance</label>
                  <input
                    type="number"
                    step="0.01"
                    name="newbalance_dest"
                    value={formData.newbalance_dest}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-1.5 rounded-lg bg-brand-darkest border border-brand-border text-white text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center gap-3">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-2.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-medium text-xs rounded-xl shadow-lg shadow-blue-500/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{loading ? 'Evaluating Model...' : 'Score Transaction'}</span>
              </button>

              <button
                type="button"
                onClick={handleCompareMultiModel}
                disabled={multiLoading}
                className="py-2.5 px-4 bg-brand-slate hover:bg-slate-700 text-slate-200 font-medium text-xs rounded-xl border border-brand-border transition-all flex items-center gap-2 cursor-pointer"
                title="Evaluate simultaneously across all 6 trained algorithms"
              >
                <GitCompare className="w-4 h-4 text-indigo-400" />
                <span>{multiLoading ? 'Comparing...' : 'Multi-Model Consensus'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Results Column */}
        <div className="lg:col-span-6 space-y-6">
          {predictionResult ? (
            <div className="glass-card p-6 rounded-2xl border border-brand-border space-y-6">
              {/* Verdict Header Badge */}
              <div className="flex items-center justify-between pb-4 border-b border-brand-border">
                <div>
                  <span className="text-xs text-slate-400 block font-mono">
                    Evaluation Model: {predictionResult.model_version} ({predictionResult.selected_algorithm || 'Production'})
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    {predictionResult.is_fraud ? (
                      <div className="flex items-center gap-2 text-rose-400 font-bold text-lg">
                        <ShieldAlert className="w-5 h-5" />
                        <span>FRAUD ALERT FLAGGED</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-emerald-400 font-bold text-lg">
                        <ShieldCheck className="w-5 h-5" />
                        <span>LEGITIMATE TRANSACTION</span>
                      </div>
                    )}
                  </div>
                </div>

                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                  predictionResult.severity === 'CRITICAL'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    : predictionResult.severity === 'MEDIUM'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                }`}>
                  {predictionResult.severity}
                </span>
              </div>

              {/* Gauge & Metrics Row */}
              <div className="flex items-center justify-around p-4 rounded-xl bg-brand-darkest/70 border border-brand-border">
                <div className="text-center">
                  <span className="text-xs text-slate-400">Risk Score</span>
                  <div className={`text-4xl font-extrabold font-mono mt-1 ${
                    predictionResult.risk_score > 70
                      ? 'text-rose-400'
                      : predictionResult.risk_score > 30
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}>
                    {predictionResult.risk_score}
                    <span className="text-xs text-slate-500">/100</span>
                  </div>
                  <div className={`mt-1 text-xs font-bold uppercase tracking-wider ${
                    predictionResult.risk_score > 70
                      ? 'text-rose-400'
                      : predictionResult.risk_score > 30
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}>
                    {predictionResult.risk_category}
                  </div>
                </div>

                <div className="h-16 w-px bg-brand-border" />

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-slate-400">Fraud Probability:</span>
                    <div className="font-mono font-bold text-white text-base">
                      {(predictionResult.fraud_probability * 100).toFixed(2)}%
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">Decision Threshold:</span>
                    <div className="font-mono text-slate-300">
                      {Number(predictionResult.decision_threshold).toFixed(4)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Natural Language Summary Rationale */}
              <div className="py-2 border-b border-brand-border">
                <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-blue-400" />
                  Investigative Narrative
                </div>
                <p className="text-xs text-slate-300 leading-relaxed bg-brand-darkest/60 p-3 rounded-lg border border-brand-border">
                  {predictionResult.summary_rationale}
                </p>
              </div>

              {/* Authentic SHAP Attribution Waterfall */}
              <div className="pt-2">
                <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3 flex items-center justify-between">
                  <span>SHAP Feature Impacts</span>
                  <span className="text-[10px] text-slate-400 font-mono">TreeExplainer</span>
                </div>

                <div className="space-y-3">
                  {predictionResult.top_contributing_features?.map((item, idx) => {
                    const isPositive = item.impact_direction === 'Increases Risk';
                    return (
                      <div key={idx} className="p-3 rounded-lg bg-brand-darkest/40 border border-brand-border text-xs space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-200">{item.display_name}</span>
                          <span className={`font-mono text-[11px] font-bold px-1.5 py-0.5 rounded ${
                            isPositive
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          }`}>
                            {item.shap_value > 0 ? `+${item.shap_value.toFixed(4)}` : item.shap_value.toFixed(4)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-normal">
                          {item.explanation}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-card p-8 rounded-2xl border border-brand-border text-center flex flex-col items-center justify-center h-full min-h-[380px]">
              <div className="w-16 h-16 rounded-2xl bg-blue-600/10 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-4">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-white mb-1">Awaiting Transaction Parameters</h3>
              <p className="text-xs text-slate-400 max-w-sm">
                Fill in the form on the left or select an authentic PaySim preset above to run immediate ML evaluation.
              </p>
            </div>
          )}

          {/* Multi-Model Comparison Consensus Card */}
          {multiModelResult && (
            <div className="glass-card p-5 rounded-2xl border border-indigo-500/30 bg-indigo-950/10 space-y-4">
              <div className="flex items-center justify-between border-b border-brand-border pb-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  <h3 className="font-semibold text-white text-sm">Multi-Model Consensus & Disagreement Audit</h3>
                </div>
                <span className={`text-xs px-2.5 py-0.5 rounded font-bold font-mono ${
                  multiModelResult.consensus.consensus_decision === 'FRAUD'
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}>
                  {multiModelResult.consensus.consensus_decision} ({multiModelResult.consensus.fraud_votes}/{multiModelResult.consensus.total_models} Votes)
                </span>
              </div>

              {multiModelResult.consensus.has_disagreement && (
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Model Disagreement Detected! Inspect the individual algorithm classifications below.</span>
                </div>
              )}

              <div className="space-y-2">
                {Object.entries(multiModelResult.multi_model_predictions).map(([mKey, mVal]) => (
                  <div key={mKey} className="flex items-center justify-between p-2.5 rounded-lg bg-brand-darkest/70 border border-brand-border text-xs">
                    <div>
                      <span className="font-semibold text-white">{mVal.algorithm}</span>
                      <span className="text-[11px] text-slate-400 font-mono ml-2">Thresh: {mVal.threshold}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-slate-300">{(mVal.probability * 100).toFixed(2)}% Prob</span>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        mVal.is_fraud
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      }`}>
                        {mVal.is_fraud ? 'FRAUD' : 'LEGIT'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
