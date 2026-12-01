import React, { useState, useEffect } from 'react';
import {
  GitCompare,
  CheckCircle2,
  Award,
  Layers,
  TrendingUp,
  Cpu,
  BarChart2,
  RefreshCw
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid
} from 'recharts';
import { mlAPI } from '../services/api';

export default function ModelComparisonPage() {
  const [comparisonData, setComparisonData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchComparison = async () => {
    setLoading(true);
    try {
      const res = await mlAPI.getComparison();
      setComparisonData(res.data);
    } catch (err) {
      console.error('Failed to load model comparison:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComparison();
  }, []);

  const chartData = comparisonData?.models?.map((m) => ({
    name: m.algorithm.replace(' Classifier', '').replace(' (Unsupervised)', ''),
    'F1 Score': m.test_metrics.f1_score,
    'Recall': m.test_metrics.recall,
    'Precision': m.test_metrics.precision,
    'PR-AUC': m.test_metrics.pr_auc,
  })) || [];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Machine Learning Model Comparison</h1>
          <p className="text-xs text-slate-400 mt-1">
            Empirical benchmark of 5 supervised algorithms and unsupervised Isolation Forest on unseen test data
          </p>
        </div>
        <button
          onClick={fetchComparison}
          disabled={loading}
          className="px-3.5 py-2 rounded-lg bg-brand-slate hover:bg-brand-border border border-brand-border text-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} /> Refresh Benchmarks
        </button>
      </div>

      {/* Production Selection Banner */}
      {comparisonData && (
        <div className="glass-card p-6 rounded-2xl border border-blue-500/40 bg-blue-950/20 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0">
              <Award className="w-7 h-7" />
            </div>
            <div>
              <div className="text-xs font-semibold text-blue-400 uppercase tracking-wider">Selected Production Model</div>
              <h2 className="text-xl font-bold text-white mt-0.5">{comparisonData.selected_algorithm}</h2>
              <p className="text-xs text-slate-300 mt-1">
                Optimized on Validation PR-AUC & F1-Score • Decision Threshold: <strong className="font-mono text-white">{comparisonData.optimal_threshold}</strong>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono text-slate-300">
            <div className="p-3 rounded-lg bg-brand-darkest/70 border border-brand-border text-center">
              <div className="text-[10px] text-slate-400 uppercase">Dataset Version</div>
              <div className="font-bold text-white mt-0.5">{comparisonData.version || 'v2.0.0'}</div>
            </div>
            <div className="p-3 rounded-lg bg-brand-darkest/70 border border-brand-border text-center">
              <div className="text-[10px] text-slate-400 uppercase">Evaluation Pool</div>
              <div className="font-bold text-emerald-400 mt-0.5">
                {((comparisonData.test_fraud_cases || 0) + (comparisonData.test_legitimate_cases || 0)).toLocaleString()} Test Records
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Benchmark Metric Comparison Bar Chart */}
      <div className="glass-card p-6 rounded-2xl border border-brand-border">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Multi-Metric Evaluation Chart (Unseen Test Data)</h2>
            <p className="text-xs text-slate-400 mt-0.5">Comparing Precision, Recall, F1-Score, and PR-AUC</p>
          </div>
        </div>
        <div className="h-72 w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2e4f" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 1.05]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e2e4f', borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend />
                <Bar dataKey="F1 Score" fill="#10b981" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Recall" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Precision" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                <Bar dataKey="PR-AUC" fill="#8b5cf6" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">Loading benchmark chart...</div>
          )}
        </div>
      </div>

      {/* Comparative Results Table */}
      <div className="glass-card rounded-2xl border border-brand-border overflow-hidden">
        <div className="p-6 border-b border-brand-border">
          <h2 className="text-base font-bold text-white">Algorithm Benchmark Performance Table</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Strict evaluation against {((comparisonData?.test_fraud_cases || 0) + (comparisonData?.test_legitimate_cases || 0)).toLocaleString()} isolated test transactions ({(comparisonData?.test_fraud_cases || 0).toLocaleString()} Fraudulent, {(comparisonData?.test_legitimate_cases || 0).toLocaleString()} Legitimate)
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-brand-darkest/70 text-slate-400 uppercase tracking-wider text-[11px] border-b border-brand-border">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Algorithm</th>
                <th className="py-3.5 px-4 font-semibold">Accuracy</th>
                <th className="py-3.5 px-4 font-semibold">Precision</th>
                <th className="py-3.5 px-4 font-semibold">Recall</th>
                <th className="py-3.5 px-4 font-semibold">F1-Score</th>
                <th className="py-3.5 px-4 font-semibold">ROC-AUC</th>
                <th className="py-3.5 px-4 font-semibold">PR-AUC</th>
                <th className="py-3.5 px-4 font-semibold">Decision Threshold</th>
                <th className="py-3.5 px-4 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {comparisonData?.models?.map((m) => {
                const isSelected = m.key === comparisonData.selected_key;
                const tm = m.test_metrics;

                return (
                  <tr
                    key={m.key}
                    className={`transition-colors ${
                      isSelected ? 'bg-blue-950/30 font-medium' : 'hover:bg-brand-slate/40'
                    }`}
                  >
                    <td className="py-3.5 px-4 flex items-center gap-2">
                      {isSelected && <Award className="w-4 h-4 text-blue-400 shrink-0" />}
                      <span className="font-semibold text-white">{m.algorithm}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono">{(tm.accuracy * 100).toFixed(2)}%</td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-amber-300">
                      {(tm.precision * 100).toFixed(2)}%
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-blue-300">
                      {(tm.recall * 100).toFixed(2)}%
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                      {tm.f1_score.toFixed(4)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">{tm.roc_auc.toFixed(4)}</td>
                    <td className="py-3.5 px-4 font-mono text-purple-300">{tm.pr_auc.toFixed(4)}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-400">{m.optimal_threshold.toFixed(4)}</td>
                    <td className="py-3.5 px-4 text-right">
                      {isSelected ? (
                        <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30 text-[10px] font-bold">
                          PRODUCTION
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">
                          CANDIDATE
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confusion Matrix Grid */}
      <div>
        <h2 className="text-base font-bold text-white mb-4">Confusion Matrix Diagnostics</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {comparisonData?.models?.map((m) => {
            const cm = m.test_metrics.confusion_matrix;
            return (
              <div key={`cm-${m.key}`} className="glass-card p-5 rounded-xl border border-brand-border">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-bold text-xs text-white truncate">{m.algorithm}</span>
                  <span className="text-[10px] font-mono text-slate-400">F1: {m.test_metrics.f1_score}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-center text-xs">
                  <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-500/30">
                    <div className="text-[10px] text-emerald-400 font-semibold">True Negatives (TN)</div>
                    <div className="text-base font-bold font-mono text-white mt-1">{cm.true_negatives.toLocaleString()}</div>
                    <div className="text-[9px] text-slate-400">Correctly Cleared</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-rose-950/20 border border-rose-500/30">
                    <div className="text-[10px] text-rose-400 font-semibold">False Positives (FP)</div>
                    <div className="text-base font-bold font-mono text-white mt-1">{cm.false_positives.toLocaleString()}</div>
                    <div className="text-[9px] text-slate-400">False Alarms</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-amber-950/20 border border-amber-500/30">
                    <div className="text-[10px] text-amber-400 font-semibold">False Negatives (FN)</div>
                    <div className="text-base font-bold font-mono text-white mt-1">{cm.false_negatives.toLocaleString()}</div>
                    <div className="text-[9px] text-slate-400">Missed Frauds</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-blue-950/20 border border-blue-500/30">
                    <div className="text-[10px] text-blue-400 font-semibold">True Positives (TP)</div>
                    <div className="text-base font-bold font-mono text-white mt-1">{cm.true_positives.toLocaleString()}</div>
                    <div className="text-[9px] text-slate-400">Detected Frauds</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
