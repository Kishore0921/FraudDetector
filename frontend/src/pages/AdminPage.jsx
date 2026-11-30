import React, { useState, useEffect } from 'react';
import {
  Settings,
  Users,
  Database,
  Server,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Cpu,
  Layers,
  Activity
} from 'lucide-react';
import { adminAPI } from '../services/api';

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes] = await Promise.all([
        adminAPI.getSystemStats(),
        adminAPI.getUsers(),
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      console.error('Failed to load admin telemetry', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">System Administration & Infrastructure</h1>
          <p className="text-xs text-slate-400 mt-1">Platform health, database configuration, and analyst identity management</p>
        </div>
        <button
          onClick={fetchAdminData}
          disabled={loading}
          className="px-3.5 py-2 rounded-lg bg-brand-slate hover:bg-brand-border border border-brand-border text-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} /> Refresh Telemetry
        </button>
      </div>

      {/* System Infrastructure Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Operational Status</span>
            <div className="mt-2 text-2xl font-bold font-mono text-emerald-400 flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
              {stats.status}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">API Endpoints Operational</p>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Database Engine</span>
            <div className="mt-2 text-2xl font-bold font-mono text-white uppercase">
              {stats.database_backend}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">SQLAlchemy ORM Layer</p>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Registered Analysts</span>
            <div className="mt-2 text-2xl font-bold font-mono text-blue-400">
              {stats.total_users} Accounts
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Active Credentials</p>
          </div>

          <div className="glass-card p-5 rounded-xl border border-brand-border">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Open Investigations</span>
            <div className="mt-2 text-2xl font-bold font-mono text-amber-400">
              {stats.pending_investigations} Pending
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Awaiting Analyst Triage</p>
          </div>
        </div>
      )}

      {/* Active Model Stack */}
      {stats?.active_models && (
        <div className="glass-card p-6 rounded-2xl border border-brand-border space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider">
            <Cpu className="w-4 h-4 text-blue-400" />
            Trained Model Ensemble Stack
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {stats.active_models.map((m, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-brand-darkest/60 border border-brand-border text-xs flex items-center justify-between">
                <span className="font-semibold text-slate-200">{m}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono">
                  READY
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* User Management Table */}
      <div className="glass-card rounded-2xl border border-brand-border overflow-hidden">
        <div className="p-6 border-b border-brand-border flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Security Analyst & Administrator Directory</h2>
            <p className="text-xs text-slate-400 mt-0.5">Users authorized to perform transaction reviews and model evaluations</p>
          </div>
          <span className="px-3 py-1 rounded-lg bg-blue-600/10 text-blue-400 border border-blue-500/30 text-xs font-semibold">
            {users.length} Users
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-brand-darkest/70 text-slate-400 uppercase tracking-wider text-[11px] border-b border-brand-border">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Username</th>
                <th className="py-3.5 px-4 font-semibold">Full Name</th>
                <th className="py-3.5 px-4 font-semibold">Email</th>
                <th className="py-3.5 px-4 font-semibold">Role</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-brand-slate/40 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-white">{u.username}</td>
                  <td className="py-3.5 px-4 text-slate-300">{u.full_name || '—'}</td>
                  <td className="py-3.5 px-4 text-slate-400 font-mono">{u.email}</td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      u.role === 'admin'
                        ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        : 'bg-slate-800 text-slate-300 border border-slate-700'
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 text-emerald-400 text-[11px] font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Active
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-slate-400 text-[11px]">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
