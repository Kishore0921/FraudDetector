import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, User, Shield, Terminal, Database } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="h-16 border-b border-brand-border bg-brand-navy/90 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-20">
      {/* Left Info Badges */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-blue-950/40 border border-blue-800/40 text-xs text-blue-300">
          <Terminal className="w-3.5 h-3.5 text-blue-400" />
          <span>Pipeline: <strong className="text-white">v1.0.0 (Production)</strong></span>
        </div>
        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-md bg-slate-900 border border-slate-700/50 text-xs text-slate-300">
          <Database className="w-3.5 h-3.5 text-emerald-400" />
          <span>Persistence: <strong className="text-white">Active</strong></span>
        </div>
      </div>

      {/* Right User Controls */}
      <div className="flex items-center gap-4">
        {isAuthenticated ? (
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-sm font-semibold text-white leading-none">
                {user?.full_name || user?.username}
              </div>
              <div className="text-[11px] text-blue-400 uppercase font-mono tracking-wider mt-0.5">
                {user?.role}
              </div>
            </div>
            <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-300 font-semibold text-xs">
              {user?.username?.slice(0, 2).toUpperCase()}
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/login')}
              className="px-3 py-1.5 text-xs font-medium rounded-lg text-slate-200 hover:bg-brand-slate transition-colors"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate('/register')}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors"
            >
              Register
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
