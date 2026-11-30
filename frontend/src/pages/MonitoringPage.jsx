import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Filter,
  RefreshCw,
  MessageSquare,
  FileCheck,
  XCircle,
  ExternalLink
} from 'lucide-react';
import { adminAPI } from '../services/api';

export default function MonitoringPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [actionNotes, setActionNotes] = useState('');
  const [actionStatus, setActionStatus] = useState('UNDER_REVIEW');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.alert_status = statusFilter;
      const res = await adminAPI.getAlerts(params);
      setAlerts(res.data);
    } catch (err) {
      console.error('Failed to load fraud alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [statusFilter]);

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selectedAlert) return;
    setSubmitting(true);
    try {
      await adminAPI.updateAlertStatus(selectedAlert.id, actionStatus, actionNotes);
      setFeedbackMsg(`Alert #${selectedAlert.id} updated to ${actionStatus}.`);
      setSelectedAlert(null);
      setActionNotes('');
      fetchAlerts();
      setTimeout(() => setFeedbackMsg(''), 4000);
    } catch (err) {
      console.error('Failed to update alert:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Suspicious Transaction Incident Monitoring</h1>
          <p className="text-xs text-slate-400 mt-1">
            Triage, investigate, and manage review statuses for high-risk and anomalous financial events
          </p>
        </div>
        <button
          onClick={fetchAlerts}
          disabled={loading}
          className="px-3.5 py-2 rounded-lg bg-brand-slate hover:bg-brand-border border border-brand-border text-slate-200 text-xs font-semibold flex items-center gap-2 self-start transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} /> Refresh Queue
        </button>
      </div>

      {feedbackMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Status Filter Tabs */}
      <div className="glass-card p-3 rounded-xl border border-brand-border flex flex-wrap items-center gap-2">
        <button
          onClick={() => setStatusFilter('')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            statusFilter === '' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-brand-slate'
          }`}
        >
          All Incidents ({alerts.length})
        </button>
        <button
          onClick={() => setStatusFilter('PENDING')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            statusFilter === 'PENDING' ? 'bg-amber-600 text-white' : 'text-amber-400 hover:bg-brand-slate'
          }`}
        >
          Pending Review
        </button>
        <button
          onClick={() => setStatusFilter('UNDER_REVIEW')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            statusFilter === 'UNDER_REVIEW' ? 'bg-blue-700 text-white' : 'text-blue-400 hover:bg-brand-slate'
          }`}
        >
          Under Active Review
        </button>
        <button
          onClick={() => setStatusFilter('CONFIRMED_FRAUD')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            statusFilter === 'CONFIRMED_FRAUD' ? 'bg-rose-700 text-white' : 'text-rose-400 hover:bg-brand-slate'
          }`}
        >
          Confirmed Fraud
        </button>
        <button
          onClick={() => setStatusFilter('DISMISSED')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            statusFilter === 'DISMISSED' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:bg-brand-slate'
          }`}
        >
          Dismissed
        </button>
      </div>

      {/* Alerts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full py-16 text-center text-slate-500">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-400" />
            Loading incident queue...
          </div>
        ) : alerts.length > 0 ? (
          alerts.map((alert) => {
            const isHigh = alert.risk_score > 70;
            return (
              <div
                key={alert.id}
                className={`glass-card p-5 rounded-xl border flex flex-col justify-between transition-all hover:border-slate-500 ${
                  alert.status === 'CONFIRMED_FRAUD'
                    ? 'border-rose-500/40 bg-rose-950/10'
                    : alert.status === 'PENDING'
                    ? 'border-amber-500/40'
                    : 'border-brand-border'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs font-bold text-white">{alert.transaction_ref}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      alert.status === 'CONFIRMED_FRAUD'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : alert.status === 'UNDER_REVIEW'
                        ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        : alert.status === 'DISMISSED'
                        ? 'bg-slate-800 text-slate-400'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}>
                      {alert.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs mb-3 pb-3 border-b border-brand-border/60">
                    <div>
                      <span className="text-slate-400">Amount:</span>
                      <div className="font-mono font-bold text-white mt-0.5">
                        ${alert.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">Type / Score:</span>
                      <div className="font-mono font-bold mt-0.5">
                        <span className="text-slate-300 mr-1.5">{alert.type}</span>
                        <span className={isHigh ? 'text-rose-400' : 'text-amber-400'}>
                          {alert.risk_score}/100
                        </span>
                      </div>
                    </div>
                  </div>

                  {alert.notes && (
                    <div className="p-2.5 rounded bg-brand-darkest/70 border border-brand-border/50 text-[11px] text-slate-300 leading-relaxed mb-4">
                      {alert.notes}
                    </div>
                  )}
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">
                    {new Date(alert.created_at).toLocaleDateString()}
                  </span>
                  <button
                    onClick={() => {
                      setSelectedAlert(alert);
                      setActionStatus(alert.status);
                      setActionNotes(alert.notes || '');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-xs font-semibold transition-colors"
                  >
                    Manage Status
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full py-16 text-center text-slate-500 glass-card rounded-2xl border border-brand-border">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-white">Incident Queue Clear</h3>
            <p className="text-xs text-slate-400 mt-1">No alerts matching this filter criteria.</p>
          </div>
        )}
      </div>

      {/* Review Management Action Modal */}
      {selectedAlert && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-lg rounded-2xl border border-brand-border p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-brand-border">
              <div>
                <h3 className="text-base font-bold text-white">Investigative Resolution</h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">{selectedAlert.transaction_ref}</p>
              </div>
              <button
                onClick={() => setSelectedAlert(null)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateStatus} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Update Investigation Status
                </label>
                <select
                  value={actionStatus}
                  onChange={(e) => setActionStatus(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-brand-darkest border border-brand-border text-white text-sm focus:outline-none focus:border-blue-500"
                >
                  <option value="PENDING">PENDING (Awaiting Analyst)</option>
                  <option value="UNDER_REVIEW">UNDER_REVIEW (Active Investigation)</option>
                  <option value="CONFIRMED_FRAUD">CONFIRMED_FRAUD (Block Account / Chargeback)</option>
                  <option value="DISMISSED">DISMISSED (False Alarm / Cleared)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Analyst Audit Notes
                </label>
                <textarea
                  rows={3}
                  value={actionNotes}
                  onChange={(e) => setActionNotes(e.target.value)}
                  placeholder="Record verification actions taken, customer contact outcome, or evidence..."
                  className="w-full p-3 rounded-lg bg-brand-darkest border border-brand-border text-white text-xs focus:outline-none focus:border-blue-500 leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedAlert(null)}
                  className="px-4 py-2 rounded-lg bg-brand-slate text-xs font-semibold text-slate-300 hover:bg-brand-border transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg shadow-blue-500/20 transition-all disabled:opacity-50"
                >
                  {submitting ? 'Updating...' : 'Commit Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
