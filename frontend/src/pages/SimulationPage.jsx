import React, { useState } from 'react';
import {
  PlayCircle,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Cpu,
  Layers,
  Sparkles,
  CheckCircle2,
  Sliders
} from 'lucide-react';
import { simulationAPI } from '../services/api';

export default function SimulationPage() {
  const [numTransactions, setNumTransactions] = useState(10);
  const [includeFraud, setIncludeFraud] = useState(true);
  const [simulatedResults, setSimulatedResults] = useState([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [feedback, setFeedback] = useState('');

  const handleRunSimulation = async () => {
    setIsSimulating(true);
    setFeedback('');
    try {
      const res = await simulationAPI.runSimulation(numTransactions, includeFraud);
      setSimulatedResults(res.data);
      setFeedback(`Simulation successful. Processed ${res.data.length} transactions sequentially.`);
    } catch (err) {
      console.error('Simulation failed:', err);
      setFeedback('Simulation failed. Please verify backend service.');
    } finally {
      setIsSimulating(false);
    }
  };

  const highRiskCount = simulatedResults.filter((t) => (t.prediction?.risk_score ?? 0) > 70).length;
  const legitCount = simulatedResults.filter((t) => (t.prediction?.risk_score ?? 0) <= 30).length;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Sequential Real-Time Transaction Simulation</h1>
        <p className="text-xs text-slate-400 mt-1">
          Stream simulated batches from the authentic PaySim evaluation pool through the live ML inference pipeline.
        </p>
      </div>

      {/* Disclaimers & Info */}
      <div className="p-4 rounded-xl bg-blue-950/30 border border-blue-500/30 text-xs text-slate-300 flex items-start gap-3">
        <Sparkles className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-blue-300">Simulation Environment Notice:</strong> All transactions executed in this view are clearly labeled as <strong className="text-white">SIMULATED</strong> and stored with persistent simulation flags. No actual connection to live consumer payment processors is claimed.
        </div>
      </div>

      {/* Simulation Controls Card */}
      <div className="glass-card p-6 sm:p-8 rounded-2xl border border-brand-border space-y-6">
        <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider">
          <Sliders className="w-4 h-4 text-blue-400" />
          Simulation Configuration
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Batch Volume (Transactions)
            </label>
            <div className="flex gap-2">
              {[5, 10, 20, 30].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setNumTransactions(count)}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                    numTransactions === count
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                      : 'bg-brand-darkest text-slate-400 border border-brand-border hover:text-white'
                  }`}
                >
                  {count} Txns
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Adversarial Fraud Injection
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIncludeFraud(true)}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                  includeFraud
                    ? 'bg-rose-600/30 text-rose-300 border border-rose-500/50'
                    : 'bg-brand-darkest text-slate-400 border border-brand-border hover:text-white'
                }`}
              >
                Include Fraud Vectors
              </button>
              <button
                type="button"
                onClick={() => setIncludeFraud(false)}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                  !includeFraud
                    ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/50'
                    : 'bg-brand-darkest text-slate-400 border border-brand-border hover:text-white'
                }`}
              >
                Legitimate Only
              </button>
            </div>
          </div>

          <div className="flex items-end">
            <button
              onClick={handleRunSimulation}
              disabled={isSimulating}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-xl shadow-blue-500/25 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSimulating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Processing Stream...
                </>
              ) : (
                <>
                  <PlayCircle className="w-4 h-4" /> Start Simulation Stream
                </>
              )}
            </button>
          </div>
        </div>

        {feedback && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>{feedback}</span>
          </div>
        )}
      </div>

      {/* Stream Outcomes Live Telemetry */}
      {simulatedResults.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-card p-4 rounded-xl border border-brand-border text-center">
              <span className="text-[11px] text-slate-400 uppercase">Stream Ingested</span>
              <div className="text-2xl font-bold font-mono text-white mt-1">{simulatedResults.length}</div>
            </div>
            <div className="glass-card p-4 rounded-xl border border-brand-border text-center">
              <span className="text-[11px] text-slate-400 uppercase">Legitimate Cleared</span>
              <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">{legitCount}</div>
            </div>
            <div className="glass-card p-4 rounded-xl border border-brand-border text-center">
              <span className="text-[11px] text-slate-400 uppercase">Fraud Alerts Triggered</span>
              <div className="text-2xl font-bold font-mono text-rose-400 mt-1">{highRiskCount}</div>
            </div>
          </div>

          {/* Results Table */}
          <div className="glass-card rounded-2xl border border-brand-border overflow-hidden">
            <div className="p-4 border-b border-brand-border flex items-center justify-between">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Simulated Stream Telemetry Feed</h2>
              <span className="text-xs text-slate-400 font-mono">Sequential ML Evaluation</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-brand-darkest/70 text-slate-400 uppercase tracking-wider text-[11px] border-b border-brand-border">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Simulated ID</th>
                    <th className="py-3 px-4 font-semibold">Type</th>
                    <th className="py-3 px-4 font-semibold">Amount</th>
                    <th className="py-3 px-4 font-semibold">Origin Account</th>
                    <th className="py-3 px-4 font-semibold">Destination Account</th>
                    <th className="py-3 px-4 font-semibold">Risk Score</th>
                    <th className="py-3 px-4 font-semibold">Interception Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border font-mono">
                  {simulatedResults.map((txn) => {
                    const pred = txn.prediction;
                    const isFraud = pred?.is_fraud;
                    const score = pred?.risk_score ?? 0;
                    return (
                      <tr key={txn.id} className="hover:bg-brand-slate/40 transition-colors">
                        <td className="py-3 px-4 text-slate-200">
                          {txn.transaction_id}
                          <span className="ml-2 px-1.5 py-0.5 rounded bg-blue-900/40 text-blue-300 border border-blue-500/30 text-[9px]">
                            SIMULATED
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-300">{txn.type}</td>
                        <td className="py-3 px-4 text-white font-bold">
                          ${txn.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 text-slate-400">{txn.name_orig}</td>
                        <td className="py-3 px-4 text-slate-400">{txn.name_dest}</td>
                        <td className="py-3 px-4">
                          <span className={`font-bold ${
                            score > 70 ? 'text-rose-400' : score > 30 ? 'text-amber-400' : 'text-emerald-400'
                          }`}>
                            {score}/100
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isFraud
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                              : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          }`}>
                            {isFraud ? <ShieldAlert className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                            {isFraud ? 'FLAGGED FRAUD' : 'APPROVED'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
