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

const navigationItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Transaction Analysis', path: '/transaction-analysis', icon: ShieldCheck, highlight: true },
  { name: 'Transaction History', path: '/history', icon: History },
  { name: 'Fraud Monitoring', path: '/monitoring', icon: AlertTriangle },
  { name: 'Fraud Analytics', path: '/analytics', icon: BarChart3 },
  { name: 'ML Model Lab', path: '/models/laboratory', icon: FlaskConical },
  { name: 'Model Comparison', path: '/models/compare', icon: GitCompare },
  { name: 'Model Evaluation', path: '/models/evaluation', icon: Activity },
  { name: 'Live Simulation', path: '/simulation', icon: PlayCircle },
  { name: 'System Management', path: '/system-management', icon: Settings },
];

export default function Sidebar() {
  return (
    <aside className="w-64 bg-brand-navy border-r border-brand-border flex flex-col shrink-0 h-screen sticky top-0">
      {/* Brand Logo */}
      <div className="h-14 flex items-center px-6 border-b border-brand-border bg-brand-darkest/60">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <h1 className="font-bold text-base tracking-wide text-white">
            FRAUD<span className="text-blue-500">GUARD</span>
          </h1>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navigationItems.map((item) => {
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
    </aside>
  );
}
