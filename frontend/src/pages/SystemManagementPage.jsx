import React, { useState, useEffect } from 'react';
import {
  Database,
  RefreshCw,
  Cpu,
  Layers,
  RotateCcw,
  ShieldAlert,
  Info,
  CheckCircle2
} from 'lucide-react';
import { adminAPI, mlAPI } from '../services/api';

export default function SystemManagementPage() {
  const [stats, setStats] = useState(null);
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [retraining, setRetraining] = useState(false);
  const [retrainMessage, setRetrainMessage] = useState(null);
  const [error, setError] = useState('');

  const fetchSystemData = async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, verRes] = await Promise.all([
        adminAPI.getSystemStats(),
        mlAPI.getVersions(),
      ]);
      setStats(statsRes.data);
      setVersions(verRes.data || []);
    } catch (err) {
      console.error('Failed to load system telemetry:', err);
      setError('Failed to fetch system management telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSystemData();
  }, []);

  const handleRetrain = async () => {
    setRetraining(true);
    setRetrainMessage(null);
    try {
      const res = await mlAPI.retrain({});
      setRetrainMessage({
        type: 'success',
        text: res.data.message || 'Model retraining initiated asynchronously.',
      });
    } catch (err) {
      setRetrainMessage({
        type: 'error',
        text: err.response?.data?.detail || 'Retraining request rejected.',
      });
    } finally {
      setRetraining(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">System Management</h1>
          <p className="text-xs text-slate-400 mt-1">
            System health, database backend, dataset info, model version checkpoints, and retraining controls
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchSystemData}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-brand-slate hover:bg-brand-border border border-brand-border text-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} /> Refresh Telemetry
          </button>
          <button
            onClick={handleRetrain}
            disabled={retraining}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-blue-500/20 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${retraining ? 'animate-spin' : ''}`} />
            {retraining ? 'Starting Retrain...' : 'Trigger Model Retrain'}
          </button>
        </div>
      </div>

      {/* Security / Academic Demo Warning */}
      <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-3">
        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-amber-300">Local Academic Demonstration Notice:</strong>{' '}
          {stats?.security_notice ||
            'This application runs in single-user local demonstration mode without login barriers. Do not expose this deployment publicly without enabling access controls (DEMO_SINGLE_USER_MODE=false) and HTTPS.'}
        </div>
      </div>

      {retrainMessage && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center gap-2.5 ${
            retrainMessage.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{retrainMessage.text}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* System Infrastructure Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">System Health</span>
            <div className="mt-2 text-2xl font-bold font-mono text-emerald-400 flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
              {stats.status}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">FastAPI Inference Service Active</p>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Database Status</span>
            <div className="mt-2 text-2xl font-bold font-mono text-white uppercase">
              {stats.database_backend}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {stats.total_transactions.toLocaleString()} persisted records
            </p>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Production Model</span>
            <div className="mt-2 text-xl font-bold text-blue-400 truncate">
              {stats.model_info?.selected_algorithm || 'Random Forest'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-mono">
              Version: {stats.model_info?.version || 'v2.0.0'} • Thresh: {stats.model_info?.optimal_threshold}
            </p>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Open Alerts</span>
            <div className="mt-2 text-2xl font-bold font-mono text-amber-400">
              {stats.pending_investigations} Pending
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Out of {stats.total_fraud_alerts} total alerts
            </p>
          </div>
        </div>
      )}

      {/* Dataset & Model Metadata Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dataset Information */}
        <div className="glass-card p-6 rounded-2xl border border-brand-border space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider">
            <Database className="w-4 h-4 text-indigo-400" />
            Dataset Information (Hugging Face)
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between p-2.5 rounded-lg bg-brand-darkest/60 border border-brand-border">
              <span className="text-slate-400">Dataset Repository</span>
              <span className="font-mono font-semibold text-white">{stats?.dataset_info?.dataset_id || 'theman10/paysim'}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-brand-darkest/60 border border-brand-border">
              <span className="text-slate-400">License</span>
              <span className="font-mono text-slate-200">{stats?.dataset_info?.license || 'CC BY-SA 4.0'}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-brand-darkest/60 border border-brand-border">
              <span className="text-slate-400">Full Dataset Records</span>
              <span className="font-mono text-emerald-400 font-semibold">
                {stats?.dataset_info?.total_records?.toLocaleString() || '6,362,620'}
              </span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-brand-darkest/60 border border-brand-border">
              <span className="text-slate-400">Actual Dataset Fraud Cases</span>
              <span className="font-mono text-rose-400 font-semibold">
                {stats?.dataset_info?.fraud_records?.toLocaleString() || '8,213'}
              </span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-brand-darkest/60 border border-brand-border">
              <span className="text-slate-400">Active Training/Eval Pool</span>
              <span className="font-mono text-blue-300">
                {stats?.dataset_info?.active_training_pool?.toLocaleString() || '508,213'} records
              </span>
            </div>
          </div>
        </div>

        {/* Trained Model Ensemble Stack */}
        <div className="glass-card p-6 rounded-2xl border border-brand-border space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider">
            <Cpu className="w-4 h-4 text-blue-400" />
            Trained Model Artifacts
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(stats?.active_models || []).map((m, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-brand-darkest/60 border border-brand-border text-xs flex items-center justify-between">
                <span className="font-semibold text-slate-200 truncate mr-2">{m}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono shrink-0">
                  READY
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Model Version History */}
      <div className="glass-card p-6 rounded-2xl border border-brand-border space-y-4">
        <div className="flex items-center justify-between border-b border-brand-border pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider">
            <Layers className="w-4 h-4 text-indigo-400" />
            Model Version Checkpoints
          </div>
          <span className="text-xs text-slate-400">{versions.length} archived checkpoint(s)</span>
        </div>

        {versions.length > 0 ? (
          <div className="space-y-2">
            {versions.map((v) => (
              <div key={v.version} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-brand-darkest/60 border border-brand-border text-xs">
                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-mono font-bold">
                    {v.version}
                  </span>
                  <span className="font-semibold text-white">{v.algorithm}</span>
                  <span className="text-slate-400 font-mono">{v.date ? new Date(v.date).toLocaleString() : ''}</span>
                </div>
                <div className="flex items-center gap-4 font-mono text-slate-300">
                  <span>Recall: {v.recall != null ? `${(v.recall * 100).toFixed(2)}%` : '—'}</span>
                  <span>F1: {v.f1_score != null ? Number(v.f1_score).toFixed(4) : '—'}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs text-slate-400 py-4 text-center">No version checkpoints recorded yet.</div>
        )}
      </div>
    </div>
  );
}
