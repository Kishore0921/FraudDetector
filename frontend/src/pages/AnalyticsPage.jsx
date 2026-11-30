import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  PieChart as PieIcon,
  Activity
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid
} from 'recharts';
import { analyticsAPI } from '../services/api';

export default function AnalyticsPage() {
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [byType, setByType] = useState([]);
  const [riskDist, setRiskDist] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const [sumRes, trendsRes, typeRes, riskRes] = await Promise.all([
        analyticsAPI.getSummary(),
        analyticsAPI.getTrends(),
        analyticsAPI.getByType(),
        analyticsAPI.getRiskDistribution(),
      ]);
      setSummary(sumRes.data);
      setTrends(trendsRes.data);
      setByType(typeRes.data);
      setRiskDist(riskRes.data);
    } catch (err) {
      console.error('Failed to load analytics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Fraud Analytics & Exposure Metrics</h1>
          <p className="text-xs text-slate-400 mt-1">Deep-dive financial pattern telemetry and risk trend distributions</p>
        </div>
        <button
          onClick={fetchAnalytics}
          disabled={loading}
          className="px-3.5 py-2 rounded-lg bg-brand-slate hover:bg-brand-border border border-brand-border text-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} /> Refresh Telemetry
        </button>
      </div>

      {/* Financial Exposure KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-xl border border-brand-border">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Evaluated Volume</span>
          <div className="mt-2 text-2xl font-bold font-mono text-white">
            ${summary ? summary.total_volume_amount.toLocaleString(undefined, { minimumFractionDigits: 2 }) : '0.00'}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Across all cleared and flagged streams</p>
        </div>

        <div className="glass-card p-5 rounded-xl border border-brand-border">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Fraud Volume Intercepted</span>
          <div className="mt-2 text-2xl font-bold font-mono text-rose-400">
            ${summary ? summary.fraud_volume_amount.toLocaleString(undefined, { minimumFractionDigits: 2 }) : '0.00'}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Direct losses prevented</p>
        </div>

        <div className="glass-card p-5 rounded-xl border border-brand-border">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Overall Fraud Prevalence</span>
          <div className="mt-2 text-2xl font-bold font-mono text-amber-400">
            {summary ? summary.fraud_rate_percentage : 0}%
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Severe imbalance benchmark</p>
        </div>

        <div className="glass-card p-5 rounded-xl border border-brand-border">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Medium / High Risk Ratio</span>
          <div className="mt-2 text-2xl font-bold font-mono text-blue-400">
            {summary ? summary.high_risk_transactions + summary.medium_risk_transactions : 0}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Elevated risk transactions</p>
        </div>
      </div>

      {/* Temporal Trend Area Chart */}
      <div className="glass-card p-6 rounded-2xl border border-brand-border">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Fraud Incidents Over Simulation Steps (Hours)</h2>
            <p className="text-xs text-slate-400 mt-0.5">Sequential analysis of transaction volume and fraudulent spikes</p>
          </div>
        </div>
        <div className="h-72 w-full">
          {trends.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0}/>
                  </linearGradient>
                  <linearGradient id="colorFraud" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.7}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2e4f" />
                <XAxis dataKey="timestamp_or_step" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e2e4f', borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend />
                <Area type="monotone" dataKey="total" name="Total Transactions" stroke="#3b82f6" fillOpacity={1} fill="url(#colorTotal)" />
                <Area type="monotone" dataKey="fraud_count" name="Fraud Transactions" stroke="#ef4444" fillOpacity={1} fill="url(#colorFraud)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">Loading temporal telemetry...</div>
          )}
        </div>
      </div>

      {/* Two Column Grid: Fraud Rate by Type + Risk Tiers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fraud Rate by Type */}
        <div className="glass-card p-6 rounded-2xl border border-brand-border">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Fraud Rate (%) by Transaction Type</h2>
            <span className="text-xs text-slate-400">Relative Vulnerability</span>
          </div>
          <div className="h-64 w-full">
            {byType.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byType} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e2e4f" />
                  <XAxis dataKey="type" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} unit="%" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e2e4f', borderRadius: '8px', fontSize: '12px' }}
                    formatter={(val) => [`${val}%`, 'Fraud Rate']}
                  />
                  <Bar dataKey="fraud_rate" name="Fraud Rate (%)" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">Loading type data...</div>
            )}
          </div>
        </div>

        {/* Risk Distribution Breakdown */}
        <div className="glass-card p-6 rounded-2xl border border-brand-border">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Risk Score Categorization</h2>
            <span className="text-xs text-slate-400">Tiers</span>
          </div>
          <div className="space-y-4 pt-2">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-emerald-400">Low Risk (0–30)</span>
                <span className="font-mono text-slate-300">{riskDist?.low_risk || 0} transactions</span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full"
                  style={{
                    width: `${summary?.total_transactions ? ((riskDist?.low_risk || 0) / summary.total_transactions) * 100 : 0}%`
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-amber-400">Medium Risk (31–70)</span>
                <span className="font-mono text-slate-300">{riskDist?.medium_risk || 0} transactions</span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full"
                  style={{
                    width: `${summary?.total_transactions ? ((riskDist?.medium_risk || 0) / summary.total_transactions) * 100 : 0}%`
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-rose-400">High Risk (71–100)</span>
                <span className="font-mono text-slate-300">{riskDist?.high_risk || 0} transactions</span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-rose-500 rounded-full"
                  style={{
                    width: `${summary?.total_transactions ? ((riskDist?.high_risk || 0) / summary.total_transactions) * 100 : 0}%`
                  }}
                />
              </div>
            </div>

            <div className="mt-6 p-4 rounded-xl bg-brand-darkest/60 border border-brand-border text-xs text-slate-400 space-y-1">
              <div className="font-semibold text-slate-300 uppercase tracking-wider text-[11px]">Threshold Calibration Insight</div>
              <p>
                Decision threshold calibrated on the validation partition minimizes false positives while sustaining maximum recall on transfer drains and cash-out operations.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
