import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Database,
  Activity,
  RefreshCw,
  AlertTriangle,
  Info
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid
} from 'recharts';
import { analyticsAPI } from '../services/api';

function formatCompactCurrency(val) {
  if (val == null) return '$0.00';
  if (val >= 1e12) return `$${(val / 1e12).toFixed(2)}T`;
  if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
  return `$${Number(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function AnalyticsPage() {
  const [dataset, setDataset] = useState(null);
  const [summary, setSummary] = useState(null);
  const [appByType, setAppByType] = useState([]);
  const [riskDist, setRiskDist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = async () => {
    setLoading(true);
    setError('');
    try {
      const [dsRes, sumRes, typeRes, riskRes] = await Promise.all([
        analyticsAPI.getDataset(),
        analyticsAPI.getSummary(),
        analyticsAPI.getByType(),
        analyticsAPI.getRiskDistribution(),
      ]);
      setDataset(dsRes.data);
      setSummary(sumRes.data);
      setAppByType(typeRes.data || []);
      setRiskDist(riskRes.data);
    } catch (err) {
      console.error('Failed to load analytics:', err);
      setError('Failed to fetch analytics telemetry from backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const dsSummary = dataset?.summary;
  const dsTypes = dataset?.type_distribution || [];
  const dsTrends = dataset?.temporal_trends || [];
  const dsAmounts = dataset?.amount_distribution || [];

  const dsPieData = dsSummary ? [
    { name: 'Legitimate', value: dsSummary.legitimate_transactions, color: '#10b981' },
    { name: 'Fraudulent', value: dsSummary.fraudulent_transactions, color: '#ef4444' },
  ] : [];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Fraud Analytics &amp; Exposure Metrics</h1>
          <p className="text-xs text-slate-400 mt-1">
            Dataset ground-truth financial patterns paired with application-level ML risk prediction analytics
          </p>
        </div>
        <button
          onClick={fetchAnalytics}
          disabled={loading}
          className="px-3.5 py-2 rounded-lg bg-brand-slate hover:bg-brand-border border border-brand-border text-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors self-start cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} /> Refresh Analytics
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PART 1: PAYSIM DATASET ANALYTICS (GROUND-TRUTH LABELS)                */}
      {/* ===================================================================== */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-border pb-2.5">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-indigo-400" />
            <h2 className="text-base font-bold text-white">PaySim Dataset Analytics (Actual Labels)</h2>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-[11px] font-semibold">
            {dataset?.source_scope || 'theman10/paysim'} • Ground Truth
          </span>
        </div>

        {/* Dataset KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Dataset Total Volume</span>
            <div className="mt-2 text-2xl font-bold font-mono text-white">
              {dsSummary ? formatCompactCurrency(dsSummary.total_volume_amount) : '—'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {dsSummary ? `${dsSummary.total_transactions.toLocaleString()} records` : 'Loading...'}
            </p>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Dataset Fraud Exposure</span>
            <div className="mt-2 text-2xl font-bold font-mono text-rose-400">
              {dsSummary ? formatCompactCurrency(dsSummary.fraud_volume_amount) : '—'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {dsSummary ? `${dsSummary.fraudulent_transactions.toLocaleString()} confirmed frauds` : 'Loading...'}
            </p>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Dataset Fraud Prevalence</span>
            <div className="mt-2 text-2xl font-bold font-mono text-amber-400">
              {dsSummary ? `${dsSummary.fraud_percentage}%` : '—'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Imbalance: {dsSummary ? dsSummary.class_imbalance_ratio : '—'}
            </p>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Avg Fraud vs Overall Amount</span>
            <div className="mt-2 text-xl font-bold font-mono text-blue-400">
              {dsSummary ? formatCompactCurrency(dsSummary.average_fraud_amount) : '—'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Overall mean: {dsSummary ? formatCompactCurrency(dsSummary.average_transaction_amount) : '—'}
            </p>
          </div>
        </div>

        {/* Temporal Trends by Simulation Step */}
        <div className="glass-card p-6 rounded-2xl border border-brand-border">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Dataset Fraud Trends Across Simulation Days</h3>
              <p className="text-xs text-slate-400 mt-0.5">Actual fraud count and rate (%) over simulation steps 1–743</p>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 font-mono">
              Ground Truth
            </span>
          </div>
          <div className="h-72 w-full">
            {dsTrends.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dsTrends} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorDsFraud" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.65} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2e4f" />
                  <XAxis dataKey="timestamp_or_step" stroke="#64748b" fontSize={11} interval={2} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e2e4f', borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Legend />
                  <Area type="monotone" dataKey="fraud_count" name="Actual Fraud Cases" stroke="#ef4444" fill="url(#colorDsFraud)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                {loading ? 'Loading dataset trends...' : 'No temporal trend data available.'}
              </div>
            )}
          </div>
        </div>

        {/* Two Column Grid: Fraud Rate by Type + Amount Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Fraud Rate (%) by Transaction Type */}
          <div className="glass-card p-6 rounded-2xl border border-brand-border">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Dataset Fraud Rate (%) by Type</h3>
              <span className="text-xs text-slate-400">Ground Truth Vulnerability</span>
            </div>
            <div className="h-64 w-full">
              {dsTypes.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dsTypes} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2e4f" />
                    <XAxis dataKey="type" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} unit="%" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e2e4f', borderRadius: '8px', fontSize: '12px' }}
                      formatter={(val) => [`${val}%`, 'Actual Fraud Rate']}
                    />
                    <Bar dataKey="fraud_rate" name="Actual Fraud Rate (%)" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">
                  {loading ? 'Loading type metrics...' : 'No transaction type data available.'}
                </div>
              )}
            </div>
          </div>

          {/* Transaction Amount Distribution */}
          <div className="glass-card p-6 rounded-2xl border border-brand-border">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Fraud Rate (%) by Amount Bracket</h3>
              <span className="text-xs text-slate-400">PaySim Amount Brackets</span>
            </div>
            <div className="h-64 w-full">
              {dsAmounts.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dsAmounts} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2e4f" />
                    <XAxis dataKey="bracket" stroke="#64748b" fontSize={10} />
                    <YAxis stroke="#64748b" fontSize={11} unit="%" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e2e4f', borderRadius: '8px', fontSize: '12px' }}
                      formatter={(val, name) => [name.includes('%') ? `${val}%` : Number(val).toLocaleString(), name]}
                    />
                    <Legend />
                    <Bar dataKey="fraud_rate" name="Fraud Rate (%)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">
                  {loading ? 'Loading amount distribution...' : 'No amount distribution available.'}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Fraud vs Legitimate Dataset Breakdown */}
        <div className="glass-card p-6 rounded-2xl border border-brand-border">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            <div className="h-52">
              {dsPieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={dsPieData} cx="50%" cy="50%" innerRadius={48} outerRadius={72} paddingAngle={3} dataKey="value">
                      {dsPieData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e2e4f', borderRadius: '8px', fontSize: '12px' }} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">No class breakdown</div>
              )}
            </div>
            <div className="lg:col-span-2 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-brand-darkest/70 text-slate-400 uppercase text-[10px] border-b border-brand-border">
                  <tr>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Total Count</th>
                    <th className="py-2 px-3">Actual Frauds</th>
                    <th className="py-2 px-3">Fraud Rate</th>
                    <th className="py-2 px-3">Total Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/60 font-mono">
                  {dsTypes.map((row) => (
                    <tr key={row.type}>
                      <td className="py-2 px-3 font-semibold text-white">{row.type}</td>
                      <td className="py-2 px-3 text-slate-300">{row.count.toLocaleString()}</td>
                      <td className="py-2 px-3 text-rose-400 font-semibold">{row.fraud_count.toLocaleString()}</td>
                      <td className="py-2 px-3 text-amber-300">{row.fraud_rate}%</td>
                      <td className="py-2 px-3 text-slate-300">{formatCompactCurrency(row.total_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* PART 2: APPLICATION ML PREDICTION ANALYTICS                           */}
      {/* ===================================================================== */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-border pb-2.5">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <h2 className="text-base font-bold text-white">Application Prediction Analytics (Live ML Output)</h2>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold">
            Estimated Model Predictions (Not Verified Labels)
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Risk Categorization Breakdown */}
          <div className="glass-card p-6 rounded-2xl border border-brand-border">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Application Risk Score Categorization</h3>
              <span className="text-xs text-slate-400">
                {summary ? `${summary.total_transactions.toLocaleString()} evaluated` : '0 evaluated'}
              </span>
            </div>

            {summary && summary.total_transactions > 0 ? (
              <div className="space-y-4 pt-2">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-emerald-400">Low Risk (0–30)</span>
                    <span className="font-mono text-slate-300">{riskDist?.low_risk || 0} predictions</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${((riskDist?.low_risk || 0) / summary.total_transactions) * 100}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-amber-400">Medium Risk (31–70)</span>
                    <span className="font-mono text-slate-300">{riskDist?.medium_risk || 0} predictions</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full"
                      style={{ width: `${((riskDist?.medium_risk || 0) / summary.total_transactions) * 100}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-rose-400">High Risk (71–100)</span>
                    <span className="font-mono text-slate-300">{riskDist?.high_risk || 0} predictions</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-rose-500 rounded-full"
                      style={{ width: `${((riskDist?.high_risk || 0) / summary.total_transactions) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="pt-2 grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-brand-darkest/60 border border-brand-border">
                    <span className="text-slate-400">Evaluated Volume</span>
                    <div className="font-mono font-bold text-white mt-0.5">
                      {formatCompactCurrency(summary.total_volume_amount)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-brand-darkest/60 border border-brand-border">
                    <span className="text-slate-400">Predicted Fraud Volume</span>
                    <div className="font-mono font-bold text-rose-400 mt-0.5">
                      {formatCompactCurrency(summary.fraud_volume_amount)}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-48 flex flex-col items-center justify-center text-center text-xs text-slate-400">
                <Info className="w-6 h-6 text-slate-500 mb-2" />
                No application predictions recorded in the database yet.
              </div>
            )}
          </div>

          {/* Application Predictions by Type */}
          <div className="glass-card p-6 rounded-2xl border border-brand-border">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">App Predictions by Transaction Type</h3>
              <span className="text-xs text-slate-400">Live Prediction Flagging</span>
            </div>
            <div className="h-64 w-full">
              {appByType.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={appByType} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2e4f" />
                    <XAxis dataKey="type" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e2e4f', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Legend />
                    <Bar dataKey="count" name="Analyzed Count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="fraud_count" name="Predicted Frauds" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400">
                  <Info className="w-6 h-6 text-slate-500 mb-2" />
                  Submit transactions or run Live Simulation to populate application-level charts.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
