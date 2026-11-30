import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ShieldCheck,
  History,
  AlertTriangle,
  BarChart3,
  GitCompare,
  Activity,
  FlaskConical,
  PlayCircle,
  Settings,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navigationItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Predict Fraud', path: '/predict', icon: ShieldCheck, highlight: true },
  { name: 'Transaction History', path: '/history', icon: History },
  { name: 'Fraud Monitoring', path: '/monitoring', icon: AlertTriangle },
  { name: 'Fraud Analytics', path: '/analytics', icon: BarChart3 },
  { name: 'ML Model Lab', path: '/models/laboratory', icon: FlaskConical, highlight: true },
  { name: 'Model Comparison', path: '/models/compare', icon: GitCompare },
  { name: 'Model Evaluation', path: '/models/evaluation', icon: Activity },
  { name: 'Live Simulation', path: '/simulation', icon: PlayCircle },
  { name: 'Admin Console', path: '/admin', icon: Settings, adminOnly: true },
];

export default function Sidebar() {
  const { user, isAdmin } = useAuth();

  return (
    <aside className="w-64 bg-brand-navy border-r border-brand-border flex flex-col shrink-0 h-screen sticky top-0">
      {/* Brand Logo */}
      <div className="h-16 flex items-center px-6 border-b border-brand-border bg-brand-darkest/60">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-wide text-white">FRAUD<span className="text-blue-500">GUARD</span></h1>
            <p className="text-[10px] text-slate-400 tracking-wider uppercase font-mono">ML Risk Intelligence</p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Operations
        </div>
        {navigationItems.map((item) => {
          if (item.adminOnly && !isAdmin) return null;
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all group ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                    : item.highlight
                    ? 'text-blue-400 hover:bg-blue-950/40 hover:text-blue-300'
                    : 'text-slate-300 hover:bg-brand-slate/60 hover:text-white'
                }`
              }
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                <span>{item.name}</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </NavLink>
          );
        })}
      </div>

      {/* Footer Info Box */}
      <div className="p-4 border-t border-brand-border bg-brand-darkest/40">
        <div className="p-3 rounded-lg bg-brand-card/80 border border-brand-border text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Active Engine:</span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono text-[10px]">
              ONLINE
            </span>
          </div>
          <div className="text-[11px] text-slate-300 font-medium truncate">
            Random Forest (v2.0.0)
          </div>
          <div className="text-[10px] text-slate-400">
            Hugging Face PaySim (6.36M)
          </div>
        </div>
      </div>
    </aside>
  );
}
