import React from 'react';
import { useLocation } from 'react-router-dom';

const ROUTE_TITLES = {
  '/dashboard': 'Dashboard',
  '/transaction-analysis': 'Transaction Analysis',
  '/predict': 'Transaction Analysis',
  '/history': 'Transaction History',
  '/monitoring': 'Fraud Monitoring',
  '/analytics': 'Fraud Analytics',
  '/models/laboratory': 'ML Model Lab',
  '/models/compare': 'Model Comparison',
  '/models/evaluation': 'Model Evaluation',
  '/simulation': 'Live Simulation',
  '/system-management': 'System Management',
  '/admin': 'System Management',
};

export default function Navbar() {
  const { pathname } = useLocation();
  const title = ROUTE_TITLES[pathname] || 'FRAUDGUARD';

  return (
    <header className="h-14 border-b border-brand-border bg-brand-navy/90 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="text-sm font-semibold text-slate-200 tracking-wide">
        {title}
      </div>
      <div className="text-xs text-slate-400">
        Online Transaction Fraud Detection System
      </div>
    </header>
  );
}
