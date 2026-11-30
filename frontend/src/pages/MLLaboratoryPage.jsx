import React, { useState, useEffect } from 'react';
import {
  FlaskConical,
  Database,
  Cpu,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  Sparkles,
  BarChart2,
  TrendingUp,
  Shield,
  Layers,
  Sliders,
  Check,
  ChevronRight,
  Info
} from 'lucide-react';
import { mlAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function MLLaboratoryPage() {
  const { isAdmin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [selectedModelKey, setSelectedModelKey] = useState('random_forest');
  const [retraining, setRetraining] = useState(false);
  const [retrainMsg, setRetrainMsg] = useState(null);
  const [versions, setVersions] = useState([]);

  useEffect(() => {
    fetchLaboratoryData();
  }, []);

  const fetchLaboratoryData = async () => {
    setLoading(true);
    try {
      const res = await mlAPI.getComparison();
      setData(res.data);
      if (res.data.selected_key) {
        setSelectedModelKey(res.data.selected_key);
      }
      try {
        const vRes = await mlAPI.getVersions();
        setVersions(vRes.data || []);
      } catch (err) {
        console.error('Versions fetch error:', err);
      }
    } catch (err) {
      console.error('Error fetching ML Laboratory data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRetrain = async () => {
    if (!isAdmin) return;
    setRetraining(true);
    setRetrainMsg(null);
    try {
      const res = await mlAPI.retrain({});
      setRetrainMsg({ type: 'success', text: res.data.message || 'Retraining initiated on Hugging Face dataset.' });
    } catch (err) {
      setRetrainMsg({ type: 'error', text: err.response?.data?.detail || 'Failed to trigger retraining.' });
    } finally {
      setRetraining(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-slate-400">Loading ML Model Laboratory...</p>
        </div>
      </div>
    );
  }

  const selectedModel = data?.models?.find((m) => m.key === selectedModelKey) || data?.models?.[0];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-brand-border pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <FlaskConical className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold text-white tracking-tight">ML Model Laboratory</h1>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Algorithm research, Hugging Face dataset verification, hyperparameter profiles, and model lifecycle control.
          </p>
        </div>

        {/* Retrain Action */}
        {isAdmin && (
          <div className="flex items-center gap-3">
            <button
              onClick={handleRetrain}
              disabled={retraining}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-medium text-sm rounded-lg shadow-lg shadow-blue-500/20 disabled:opacity-50 transition-all cursor-pointer"
            >
              <RotateCcw className={`w-4 h-4 ${retraining ? 'animate-spin' : ''}`} />
              <span>{retraining ? 'Retraining...' : 'Retrain Pipeline'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Retrain Alert Notification */}
      {retrainMsg && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between text-sm ${
            retrainMsg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Info className="w-4 h-4 shrink-0" />
            <span>{retrainMsg.text}</span>
          </div>
          <button onClick={() => setRetrainMsg(null)} className="text-xs hover:underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Top Benchmark Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-brand-card/90 border border-brand-border rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Primary Architecture</span>
            <Cpu className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-2">
            <div className="text-lg font-bold text-white">{data?.selected_algorithm}</div>
            <div className="text-xs text-emerald-400 mt-0.5 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Production Deployed ({data?.version})
            </div>
          </div>
        </div>

        <div className="bg-brand-card/90 border border-brand-border rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Verified Dataset</span>
            <Database className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-2">
            <div className="text-lg font-bold text-white truncate" title={data?.dataset_source}>
              theman10/paysim
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              Hugging Face Hub (CC BY-SA 4.0)
            </div>
          </div>
        </div>

        <div className="bg-brand-card/90 border border-brand-border rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Test Set Validation Rigor</span>
            <Shield className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2">
            <div className="text-lg font-bold text-white">
              {data?.test_fraud_cases?.toLocaleString()} Fraud Cases
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              Tested on {data?.test_legitimate_cases?.toLocaleString()} Legitimate Txns
            </div>
          </div>
        </div>

        <div className="bg-brand-card/90 border border-brand-border rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Decision Boundary</span>
            <Sliders className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2">
            <div className="text-lg font-bold text-white">
              {Number(data?.optimal_threshold || 0.5).toFixed(4)}
            </div>
            <div className="text-xs text-amber-400 mt-0.5">
              F1/F2 Harmonic Optimal Threshold
            </div>
          </div>
        </div>
      </div>

      {/* Main Algorithm Matrix Table */}
      <div className="bg-brand-card border border-brand-border rounded-xl overflow-hidden shadow-lg">
        <div className="px-6 py-4 border-b border-brand-border bg-brand-navy/60 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Algorithm Benchmark & Metric Matrix</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Evaluated strictly on the untouched test partition ({data?.test_fraud_cases} frauds, {data?.test_legitimate_cases} legit).
            </p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono">
            {data?.models?.length || 0} Algorithms Compared
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-brand-darkest/70 text-slate-400 text-xs uppercase tracking-wider border-b border-brand-border">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Algorithm</th>
                <th className="py-3.5 px-3 font-semibold">Thresh</th>
                <th className="py-3.5 px-3 font-semibold">Recall</th>
                <th className="py-3.5 px-3 font-semibold">Precision</th>
                <th className="py-3.5 px-3 font-semibold">F1-Score</th>
                <th className="py-3.5 px-3 font-semibold">F2-Score</th>
                <th className="py-3.5 px-3 font-semibold">PR-AUC</th>
                <th className="py-3.5 px-3 font-semibold">ROC-AUC</th>
                <th className="py-3.5 px-3 font-semibold">Specificity</th>
                <th className="py-3.5 px-3 font-semibold">MCC</th>
                <th className="py-3.5 px-3 font-semibold">Train Time</th>
                <th className="py-3.5 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border/60">
              {data?.models?.map((m) => {
                const tm = m.test_metrics;
                const isSelected = m.key === selectedModelKey;
                const isProd = m.key === data.selected_key;

                return (
                  <tr
                    key={m.key}
                    onClick={() => setSelectedModelKey(m.key)}
                    className={`hover:bg-brand-slate/40 transition-colors cursor-pointer ${
                      isSelected ? 'bg-blue-600/10 border-l-4 border-l-blue-500' : ''
                    }`}
                  >
                    <td className="py-3 px-4 font-medium text-white flex items-center gap-2">
                      <span>{m.algorithm}</span>
                      {isProd && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          BEST
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-300 font-mono text-xs">{Number(m.optimal_threshold).toFixed(2)}</td>
                    <td className="py-3 px-3 text-emerald-400 font-bold">{(tm.recall * 100).toFixed(2)}%</td>
                    <td className="py-3 px-3 text-blue-400 font-semibold">{(tm.precision * 100).toFixed(2)}%</td>
                    <td className="py-3 px-3 text-white font-bold">{Number(tm.f1_score).toFixed(4)}</td>
                    <td className="py-3 px-3 text-purple-300">{Number(tm.f2_score || 0).toFixed(4)}</td>
                    <td className="py-3 px-3 text-slate-300">{Number(tm.pr_auc).toFixed(4)}</td>
                    <td className="py-3 px-3 text-slate-300">{Number(tm.roc_auc).toFixed(4)}</td>
                    <td className="py-3 px-3 text-slate-300">{(Number(tm.specificity || 0) * 100).toFixed(2)}%</td>
                    <td className="py-3 px-3 text-amber-300 font-mono text-xs">{Number(tm.matthews_corrcoef || 0).toFixed(4)}</td>
                    <td className="py-3 px-3 text-slate-400 text-xs">{m.training_duration_seconds ? `${m.training_duration_seconds}s` : 'N/A'}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedModelKey(m.key);
                        }}
                        className={`text-xs px-2.5 py-1 rounded transition-colors ${
                          isSelected
                            ? 'bg-blue-600 text-white font-medium'
                            : 'bg-brand-slate text-slate-300 hover:text-white'
                        }`}
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Model Deep Dive Pane */}
      {selectedModel && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Confusion Matrix Card */}
          <div className="bg-brand-card border border-brand-border rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-brand-border pb-3">
              <div>
                <h3 className="font-semibold text-white text-sm">Confusion Matrix</h3>
                <p className="text-xs text-slate-400">{selectedModel.algorithm} on Unseen Test Partition</p>
              </div>
              <span className="text-xs px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-mono">
                Thresh: {selectedModel.optimal_threshold}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-lg p-3">
                <div className="text-xs text-slate-400">True Negatives (TN)</div>
                <div className="text-xl font-bold text-emerald-400 mt-1">
                  {selectedModel.test_metrics.confusion_matrix.true_negatives.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Legitimate Cleared</div>
              </div>

              <div className="bg-rose-950/20 border border-rose-500/30 rounded-lg p-3">
                <div className="text-xs text-slate-400">False Positives (FP)</div>
                <div className="text-xl font-bold text-rose-400 mt-1">
                  {selectedModel.test_metrics.confusion_matrix.false_positives.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">False Alarms</div>
              </div>

              <div className="bg-amber-950/20 border border-amber-500/30 rounded-lg p-3">
                <div className="text-xs text-slate-400">False Negatives (FN)</div>
                <div className="text-xl font-bold text-amber-400 mt-1">
                  {selectedModel.test_metrics.confusion_matrix.false_negatives.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Missed Frauds</div>
              </div>

              <div className="bg-blue-950/20 border border-blue-500/30 rounded-lg p-3">
                <div className="text-xs text-slate-400">True Positives (TP)</div>
                <div className="text-xl font-bold text-blue-400 mt-1">
                  {selectedModel.test_metrics.confusion_matrix.true_positives.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Fraud Caught</div>
              </div>
            </div>

            <div className="text-xs text-slate-400 bg-brand-slate/30 p-3 rounded-lg border border-brand-border space-y-1">
              <div className="flex justify-between">
                <span>False Positive Rate (FPR):</span>
                <span className="font-mono text-slate-200">
                  {Number(selectedModel.test_metrics.false_positive_rate || 0).toFixed(5)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>False Negative Rate (FNR):</span>
                <span className="font-mono text-slate-200">
                  {Number(selectedModel.test_metrics.false_negative_rate || 0).toFixed(5)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Detection Rate (Recall):</span>
                <span className="font-mono text-emerald-400 font-semibold">
                  {(selectedModel.test_metrics.recall * 100).toFixed(2)}%
                </span>
              </div>
            </div>
          </div>

          {/* Feature Importances Card */}
          <div className="lg:col-span-2 bg-brand-card border border-brand-border rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-brand-border pb-3">
              <div>
                <h3 className="font-semibold text-white text-sm">Feature Importances & Attributions</h3>
                <p className="text-xs text-slate-400">Learned weights from {selectedModel.algorithm}</p>
              </div>
              <BarChart2 className="w-4 h-4 text-slate-400" />
            </div>

            {selectedModel.feature_importance && Object.keys(selectedModel.feature_importance).length > 0 ? (
              <div className="space-y-2.5 max-h-[290px] overflow-y-auto pr-2">
                {Object.entries(selectedModel.feature_importance)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 10)
                  .map(([feat, imp]) => {
                    const maxImp = Math.max(...Object.values(selectedModel.feature_importance));
                    const pct = maxImp > 0 ? (imp / maxImp) * 100 : 0;
                    return (
                      <div key={feat} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-300 font-mono">{feat}</span>
                          <span className="text-slate-400 font-mono text-[11px]">{imp.toFixed(5)}</span>
                        </div>
                        <div className="h-1.5 w-full bg-brand-slate rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <div className="py-12 text-center text-slate-500 text-sm">
                No direct feature importances for this algorithm (e.g. Unsupervised Anomaly Detection).
              </div>
            )}
          </div>
        </div>
      )}

      {/* Model Versioning History */}
      <div className="bg-brand-card border border-brand-border rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-brand-border pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            <h3 className="font-semibold text-white text-sm">Model Registry & Version Checkpoints</h3>
          </div>
          <span className="text-xs text-slate-400">Rollback & Checkpoint History</span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between p-3 rounded-lg bg-brand-slate/40 border border-brand-border text-sm">
            <div className="flex items-center gap-3">
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-mono text-xs font-bold">
                {data?.version || 'v2.0.0'}
              </span>
              <div>
                <span className="font-medium text-white">{data?.selected_algorithm} (Active Production)</span>
                <span className="text-xs text-slate-400 ml-2">Trained on 355k records from Hugging Face</span>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
              <span>Recall: {(Number(selectedModel?.test_metrics?.recall || 0) * 100).toFixed(2)}%</span>
              <span>F1: {Number(selectedModel?.test_metrics?.f1_score || 0).toFixed(4)}</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> CURRENT
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
