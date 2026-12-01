import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CreditCard,
  Database,
  Activity,
  ChevronRight,
  RefreshCw,
  DollarSign,
  Scale
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import { analyticsAPI, transactionsAPI } from '../services/api';

function formatCompactCurrency(val) {
  if (val == null) return '$0.00';
  if (val >= 1e12) return `$${(val / 1e12).toFixed(2)}T`;
  if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
  return `$${Number(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function DashboardPage() {
  const [datasetData, setDatasetData] = useState(null);
  const [appSummary, setAppSummary] = useState(null);
  const [appRiskDist, setAppRiskDist] = useState(null);
  const [recentTxns, setRecentTxns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      const [dsRes, sumRes, riskRes, txnsRes] = await Promise.all([
        analyticsAPI.getDataset(),
        analyticsAPI.getSummary(),
        analyticsAPI.getRiskDistribution(),
        transactionsAPI.list({ limit: 8 }),
      ]);
      setDatasetData(dsRes.data);
      setAppSummary(sumRes.data);
      setAppRiskDist(riskRes.data);
      setRecentTxns(txnsRes.data || []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError('Unable to fetch telemetry from backend API. Ensure FastAPI server is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const dsSummary = datasetData?.summary;
  const dsTypeStats = datasetData?.type_distribution || [];
  const dsTemporal = datasetData?.temporal_trends || [];

  const appDonutData = appSummary && appSummary.total_transactions > 0 ? [
    { name: 'Predicted Legitimate', value: appSummary.legitimate_transactions, color: '#10b981' },
    { name: 'Predicted Fraud', value: appSummary.fraudulent_transactions, color: '#ef4444' },
  ] : [];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Fraud Detection Dashboard</h1>
          <p className="text-xs text-slate-400 mt-1">
            Clear separation between PaySim dataset ground-truth benchmarks and live application ML predictions
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-brand-slate hover:bg-brand-border border border-brand-border text-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} /> Refresh Data
          </button>
          <Link
            to="/transaction-analysis"
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg shadow-blue-500/20 flex items-center gap-2 transition-colors"
          >
            <ShieldCheck className="w-4 h-4" /> Analyze Transaction
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SECTION A: PAYSIM DATASET OVERVIEW (ACTUAL GROUND-TRUTH LABELS)       */}
      {/* ===================================================================== */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-border pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">PaySim Dataset Overview</h2>
              <p className="text-[11px] text-slate-400">
                Source: {datasetData?.dataset_id || 'theman10/paysim'} ({datasetData?.license || 'CC BY-SA 4.0'}) • Actual Ground-Truth Labels
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-[11px] font-semibold self-start sm:self-auto">
            Source: PaySim Dataset (Ground Truth)
          </span>
        </div>

        {/* Dataset KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Dataset Transactions</span>
              <CreditCard className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="mt-2.5 text-2xl font-bold font-mono text-white">
              {dsSummary ? dsSummary.total_transactions.toLocaleString() : '—'}
            </div>
            <div className="mt-1.5 text-[11px] text-slate-400">
              Legit: <span className="text-emerald-400 font-mono">{dsSummary ? dsSummary.legitimate_transactions.toLocaleString() : '—'}</span>
            </div>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Actual Dataset Frauds</span>
              <ShieldAlert className="w-4 h-4 text-rose-400" />
            </div>
            <div className="mt-2.5 text-2xl font-bold font-mono text-rose-400">
              {dsSummary ? dsSummary.fraudulent_transactions.toLocaleString() : '—'}
            </div>
            <div className="mt-1.5 text-[11px] text-slate-400">
              Prevalence: <span className="text-rose-400 font-mono font-semibold">{dsSummary ? `${dsSummary.fraud_percentage}%` : '—'}</span>
            </div>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Dataset Monetary Volume</span>
              <DollarSign className="w-4 h-4 text-blue-400" />
            </div>
            <div className="mt-2.5 text-2xl font-bold font-mono text-white">
              {dsSummary ? formatCompactCurrency(dsSummary.total_volume_amount) : '—'}
            </div>
            <div className="mt-1.5 text-[11px] text-slate-400">
              Fraud Volume: <span className="text-rose-400 font-mono font-semibold">{dsSummary ? formatCompactCurrency(dsSummary.fraud_volume_amount) : '—'}</span>
            </div>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Class Imbalance Ratio</span>
              <Scale className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-2.5 text-2xl font-bold font-mono text-amber-400">
              {dsSummary ? dsSummary.class_imbalance_ratio : '—'}
            </div>
            <div className="mt-1.5 text-[11px] text-slate-400">
              Legitimate to Fraudulent ratio
            </div>
          </div>
        </div>

        {/* Dataset Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Type & Fraud Breakdown */}
          <div className="glass-card p-6 rounded-2xl border border-brand-border flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Dataset Volume & Fraud by Type</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Actual fraud counts concentrated in TRANSFER &amp; CASH_OUT</p>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-mono">
                PaySim Dataset
              </span>
            </div>
            <div className="h-60 w-full">
              {dsTypeStats.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dsTypeStats} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2e4f" />
                    <XAxis dataKey="type" stroke="#64748b" fontSize={11} />
                    <YAxis yAxisId="left" stroke="#3b82f6" fontSize={10} tickFormatter={(v) => v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : `${(v / 1e3).toFixed(0)}K`} />
                    <YAxis yAxisId="right" orientation="right" stroke="#ef4444" fontSize={10} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e2e4f', borderRadius: '8px', fontSize: '12px' }}
                      formatter={(val, name) => [Number(val).toLocaleString(), name]}
                    />
                    <Legend />
                    <Bar yAxisId="left" dataKey="count" name="Total Transactions" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="right" dataKey="fraud_count" name="Actual Frauds" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">
                  {loading ? 'Loading dataset breakdown...' : 'Dataset analytics unavailable'}
                </div>
              )}
            </div>
          </div>

          {/* Temporal Fraud Patterns */}
          <div className="glass-card p-6 rounded-2xl border border-brand-border flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Temporal Fraud Patterns (31 Days)</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Actual fraud incidence across simulation timeline</p>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-mono">
                PaySim Dataset
              </span>
            </div>
            <div className="h-60 w-full">
              {dsTemporal.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dsTemporal} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dsFraudGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.6} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2e4f" />
                    <XAxis dataKey="timestamp_or_step" stroke="#64748b" fontSize={10} interval={4} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e2e4f', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Legend />
                    <Area type="monotone" dataKey="fraud_count" name="Actual Fraud Count" stroke="#ef4444" fill="url(#dsFraudGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">
                  {loading ? 'Loading temporal dataset trends...' : 'Temporal dataset stats unavailable'}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION B: APPLICATION PREDICTION OVERVIEW (LIVE ML PREDICTIONS)      */}
      {/* ===================================================================== */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-border pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Application Prediction Overview</h2>
              <p className="text-[11px] text-slate-400">
                Transactions submitted via Transaction Analysis or Live Simulation &amp; scored by the trained ML model
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold self-start sm:self-auto">
            Source: Live Application ML Predictions
          </span>
        </div>

        {/* Application Prediction KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Analyzed by App</span>
            <div className="mt-2.5 text-2xl font-bold font-mono text-white">
              {appSummary ? appSummary.total_transactions.toLocaleString() : '0'}
            </div>
            <div className="mt-1.5 text-[11px] text-slate-400">Persisted in application database</div>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Predicted Legitimate</span>
            <div className="mt-2.5 text-2xl font-bold font-mono text-emerald-400">
              {appSummary ? appSummary.legitimate_transactions.toLocaleString() : '0'}
            </div>
            <div className="mt-1.5 text-[11px] text-slate-400">
              Low Risk: <span className="text-emerald-400 font-mono">{appRiskDist?.low_risk ?? 0}</span>
            </div>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Predicted Fraudulent</span>
            <div className="mt-2.5 text-2xl font-bold font-mono text-rose-400">
              {appSummary ? appSummary.fraudulent_transactions.toLocaleString() : '0'}
            </div>
            <div className="mt-1.5 text-[11px] text-slate-400">
              Prediction Flag Rate: <span className="text-rose-400 font-mono">{appSummary ? `${appSummary.fraud_rate_percentage}%` : '0%'}</span>
            </div>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Risk Tier Breakdown</span>
            <div className="mt-2.5 flex items-baseline gap-3 font-mono">
              <span className="text-xl font-bold text-rose-400">{appRiskDist?.high_risk ?? 0} <span className="text-[10px] font-normal text-slate-400">HIGH</span></span>
              <span className="text-xl font-bold text-amber-400">{appRiskDist?.medium_risk ?? 0} <span className="text-[10px] font-normal text-slate-400">MED</span></span>
            </div>
            <div className="mt-1.5 text-[11px] text-slate-400">High (&gt;70) &amp; Medium (31–70) risk scores</div>
          </div>
        </div>

        {/* App Prediction Chart + Recent Activity Table */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* App Prediction Ratio Donut */}
          <div className="glass-card p-6 rounded-2xl border border-brand-border flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">App Classification Split</h3>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-mono">
                ML Output
              </span>
            </div>
            <div className="h-56 w-full flex items-center justify-center">
              {appDonutData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={appDonutData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {appDonutData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e2e4f', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center space-y-2">
                  <p className="text-xs text-slate-400">No application predictions recorded yet.</p>
                  <Link
                    to="/transaction-analysis"
                    className="inline-block text-xs text-blue-400 hover:underline font-medium"
                  >
                    Submit a transaction to begin &rarr;
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Recent Analyzed Transactions Table */}
          <div className="glass-card rounded-2xl border border-brand-border overflow-hidden lg:col-span-2">
            <div className="p-5 border-b border-brand-border flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Recent Application Predictions</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Latest transactions scored in the application database</p>
              </div>
              <Link
                to="/history"
                className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1 transition-colors"
              >
                View Full History <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-brand-darkest/60 text-slate-400 uppercase tracking-wider text-[10px] border-b border-brand-border">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Reference</th>
                    <th className="py-2.5 px-4 font-semibold">Type</th>
                    <th className="py-2.5 px-4 font-semibold">Amount</th>
                    <th className="py-2.5 px-4 font-semibold">Risk Score</th>
                    <th className="py-2.5 px-4 font-semibold">ML Prediction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {recentTxns.length > 0 ? (
                    recentTxns.map((txn) => {
                      const pred = txn.prediction;
                      const isFraud = pred?.is_fraud;
                      const score = pred?.risk_score ?? 0;

                      return (
                        <tr key={txn.id} className="hover:bg-brand-slate/40 transition-colors">
                          <td className="py-2.5 px-4 font-mono font-medium text-slate-200">
                            {txn.transaction_id}
                            {txn.is_simulated && (
                              <span className="ml-1.5 text-[9px] bg-slate-800 text-slate-400 px-1 py-0.5 rounded">
                                SIM
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-slate-300">{txn.type}</td>
                          <td className="py-2.5 px-4 font-mono font-semibold text-white">
                            ${txn.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-4 font-mono font-bold">
                            <span className={score > 70 ? 'text-rose-400' : score > 30 ? 'text-amber-400' : 'text-emerald-400'}>
                              {score}/100
                            </span>
                          </td>
                          <td className="py-2.5 px-4">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              isFraud
                                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                                : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            }`}>
                              {isFraud ? 'PREDICTED FRAUD' : 'CLEARED'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-400 text-xs">
                        No transactions analyzed yet. Go to{' '}
                        <Link to="/transaction-analysis" className="text-blue-400 hover:underline">
                          Transaction Analysis
                        </Link>{' '}
                        or{' '}
                        <Link to="/simulation" className="text-blue-400 hover:underline">
                          Live Simulation
                        </Link>{' '}
                        to score transactions.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
