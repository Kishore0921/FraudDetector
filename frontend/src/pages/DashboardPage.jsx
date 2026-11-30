import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CreditCard,
  DollarSign,
  TrendingDown,
  ArrowUpRight,
  Activity,
  Layers,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend
} from 'recharts';
import { analyticsAPI, transactionsAPI } from '../services/api';

const COLORS = ['#10b981', '#ef4444', '#f59e0b', '#3b82f6'];

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [typeStats, setTypeStats] = useState([]);
  const [riskDist, setRiskDist] = useState(null);
  const [recentTxns, setRecentTxns] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [sumRes, typeRes, riskRes, txnsRes] = await Promise.all([
        analyticsAPI.getSummary(),
        analyticsAPI.getByType(),
        analyticsAPI.getRiskDistribution(),
        transactionsAPI.list({ limit: 8 }),
      ]);
      setSummary(sumRes.data);
      setTypeStats(typeRes.data);
      setRiskDist(riskRes.data);
      setRecentTxns(txnsRes.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const donutData = summary ? [
    { name: 'Legitimate', value: summary.legitimate_transactions, color: '#10b981' },
    { name: 'Fraudulent', value: summary.fraudulent_transactions, color: '#ef4444' },
  ] : [];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Executive Fraud Risk Dashboard</h1>
          <p className="text-xs text-slate-400 mt-1">Real-time telemetry, transaction flows, and risk intelligence</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-brand-slate hover:bg-brand-border border border-brand-border text-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} /> Refresh Telemetry
          </button>
          <Link
            to="/predict"
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg shadow-blue-500/20 flex items-center gap-2 transition-colors"
          >
            <ShieldCheck className="w-4 h-4" /> Evaluate Transaction
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Analyzed */}
        <div className="glass-card p-5 rounded-xl border border-brand-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Analyzed Transactions</span>
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold font-mono text-white">
            {summary ? summary.total_transactions.toLocaleString() : '—'}
          </div>
          <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-1.5">
            <span className="text-blue-400 font-medium">100% evaluated</span> through ML pipeline
          </div>
        </div>

        {/* Legitimate Safe */}
        <div className="glass-card p-5 rounded-xl border border-brand-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Legitimate Cleared</span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold font-mono text-emerald-400">
            {summary ? summary.legitimate_transactions.toLocaleString() : '—'}
          </div>
          <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-1.5">
            <span className="text-emerald-400 font-semibold font-mono">
              {summary && summary.total_transactions > 0
                ? ((summary.legitimate_transactions / summary.total_transactions) * 100).toFixed(1)
                : 0}%
            </span> approved without friction
          </div>
        </div>

        {/* Potentially Fraudulent */}
        <div className="glass-card p-5 rounded-xl border border-brand-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Potential Fraud</span>
            <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold font-mono text-rose-400">
            {summary ? summary.fraudulent_transactions.toLocaleString() : '—'}
          </div>
          <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-1.5">
            <span className="text-rose-400 font-semibold font-mono">
              {summary ? summary.fraud_rate_percentage : 0}%
            </span> detection rate
          </div>
        </div>

        {/* High Risk Intercepts */}
        <div className="glass-card p-5 rounded-xl border border-brand-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">High Risk Alerts</span>
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold font-mono text-amber-400">
            {summary ? summary.high_risk_transactions.toLocaleString() : '—'}
          </div>
          <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-1.5">
            <span className="text-amber-400 font-medium">Risk Score &gt; 70</span> requires review
          </div>
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Class Distribution Donut */}
        <div className="glass-card p-6 rounded-2xl border border-brand-border flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Classification Ratio</h2>
            <span className="text-xs font-mono text-slate-400">Decision Threshold: 0.74</span>
          </div>
          <div className="h-56 w-full flex items-center justify-center">
            {donutData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {donutData.map((entry, index) => (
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
              <div className="text-xs text-slate-500">No transaction data loaded</div>
            )}
          </div>
          <div className="mt-auto pt-4 border-t border-brand-border/60 text-xs text-slate-400 flex justify-between">
            <span>Legitimate: <strong className="text-emerald-400">{summary?.legitimate_transactions || 0}</strong></span>
            <span>Fraud: <strong className="text-rose-400">{summary?.fraudulent_transactions || 0}</strong></span>
          </div>
        </div>

        {/* Transactions by Type Bar Chart */}
        <div className="glass-card p-6 rounded-2xl border border-brand-border lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Volume & Fraud Breakdown by Type</h2>
            <span className="text-xs text-slate-400">Total vs Flagged Fraud</span>
          </div>
          <div className="h-56 w-full">
            {typeStats.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={typeStats} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <XAxis dataKey="type" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e2e4f', borderRadius: '8px', fontSize: '12px' }}
                  />
                  <Legend />
                  <Bar dataKey="count" name="Total Transactions" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="fraud_count" name="Fraud Transactions" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">Loading metrics...</div>
            )}
          </div>
          <div className="mt-auto pt-4 border-t border-brand-border/60 text-xs text-slate-400">
            Note: Fraud attempts in PaySim concentrate heavily in <strong>TRANSFER</strong> and <strong>CASH_OUT</strong> mechanisms.
          </div>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="glass-card rounded-2xl border border-brand-border overflow-hidden">
        <div className="p-6 border-b border-brand-border flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Live Evaluated Transactions Feed</h2>
            <p className="text-xs text-slate-400 mt-0.5">Most recent transactions processed by the machine learning engine</p>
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
            <thead className="bg-brand-darkest/60 text-slate-400 uppercase tracking-wider text-[11px] border-b border-brand-border">
              <tr>
                <th className="py-3 px-4 font-semibold">Reference</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Amount</th>
                <th className="py-3 px-4 font-semibold">Origin Account</th>
                <th className="py-3 px-4 font-semibold">Destination Account</th>
                <th className="py-3 px-4 font-semibold">Risk Score</th>
                <th className="py-3 px-4 font-semibold">Prediction Status</th>
                <th className="py-3 px-4 font-semibold text-right">Details</th>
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
                      <td className="py-3 px-4 font-mono font-medium text-slate-200">
                        {txn.transaction_id}
                        {txn.is_simulated && (
                          <span className="ml-1.5 text-[9px] bg-slate-800 text-slate-400 px-1 py-0.5 rounded">
                            SIM
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-brand-slate border border-brand-border text-slate-300 font-mono text-[10px]">
                          {txn.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-white">
                        ${txn.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400">{txn.name_orig}</td>
                      <td className="py-3 px-4 font-mono text-slate-400">{txn.name_dest}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className={`font-mono font-bold ${
                            score > 70 ? 'text-rose-400' : score > 30 ? 'text-amber-400' : 'text-emerald-400'
                          }`}>
                            {score}
                          </span>
                          <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                score > 70 ? 'bg-rose-500' : score > 30 ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${score}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                          isFraud
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        }`}>
                          {isFraud ? <AlertTriangle className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                          {isFraud ? 'FLAGGED FRAUD' : 'LEGITIMATE'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          to={`/history`}
                          className="text-blue-400 hover:text-blue-300 font-medium"
                        >
                          Inspect
                        </Link>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No transactions recorded yet. Submit a transaction or run simulation.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
