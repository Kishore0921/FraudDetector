import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  RefreshCw,
  Info
} from 'lucide-react';
import { transactionsAPI } from '../services/api';

export default function HistoryPage() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [txnType, setTxnType] = useState('');
  const [riskCategory, setRiskCategory] = useState('');
  const [page, setPage] = useState(0);
  const [selectedTxn, setSelectedTxn] = useState(null);
  const limit = 20;

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const params = {
        skip: page * limit,
        limit,
      };
      if (search) params.search = search;
      if (txnType) params.txn_type = txnType;
      if (riskCategory) params.risk_category = riskCategory;

      const res = await transactionsAPI.list(params);
      setTransactions(res.data);
    } catch (err) {
      console.error('Failed to load transaction history', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [page, txnType, riskCategory]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    fetchTransactions();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Historical Transaction Audit Log</h1>
          <p className="text-xs text-slate-400 mt-1">Comprehensive search, filter, and inspection of evaluated transactions</p>
        </div>
        <button
          onClick={fetchTransactions}
          disabled={loading}
          className="px-3.5 py-2 rounded-lg bg-brand-slate hover:bg-brand-border border border-brand-border text-slate-200 text-xs font-semibold flex items-center gap-2 self-start transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} /> Refresh
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card p-4 rounded-xl border border-brand-border flex flex-col md:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Reference, Origin, Recipient..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-brand-darkest/70 border border-brand-border text-white text-xs focus:outline-none focus:border-blue-500 font-mono"
          />
        </form>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Type filter */}
          <select
            value={txnType}
            onChange={(e) => {
              setTxnType(e.target.value);
              setPage(0);
            }}
            className="px-3 py-2 rounded-lg bg-brand-darkest/70 border border-brand-border text-slate-200 text-xs focus:outline-none focus:border-blue-500"
          >
            <option value="">All Transaction Types</option>
            <option value="TRANSFER">TRANSFER</option>
            <option value="CASH_OUT">CASH_OUT</option>
            <option value="PAYMENT">PAYMENT</option>
            <option value="CASH_IN">CASH_IN</option>
            <option value="DEBIT">DEBIT</option>
          </select>

          {/* Risk Category filter */}
          <select
            value={riskCategory}
            onChange={(e) => {
              setRiskCategory(e.target.value);
              setPage(0);
            }}
            className="px-3 py-2 rounded-lg bg-brand-darkest/70 border border-brand-border text-slate-200 text-xs focus:outline-none focus:border-blue-500"
          >
            <option value="">All Risk Tiers</option>
            <option value="Low Risk">Low Risk (0-30)</option>
            <option value="Medium Risk">Medium Risk (31-70)</option>
            <option value="High Risk">High Risk (71-100)</option>
          </select>
        </div>
      </div>

      {/* Transaction Table */}
      <div className="glass-card rounded-2xl border border-brand-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-brand-darkest/70 text-slate-400 uppercase tracking-wider text-[11px] border-b border-brand-border">
              <tr>
                <th className="py-3 px-4 font-semibold">Reference</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Amount</th>
                <th className="py-3 px-4 font-semibold">Origin Account</th>
                <th className="py-3 px-4 font-semibold">Destination Account</th>
                <th className="py-3 px-4 font-semibold">Risk Score</th>
                <th className="py-3 px-4 font-semibold">Decision</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-400" />
                    Fetching transactions...
                  </td>
                </tr>
              ) : transactions.length > 0 ? (
                transactions.map((txn) => {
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
                        <span className={`font-mono font-bold ${
                          score > 70 ? 'text-rose-400' : score > 30 ? 'text-amber-400' : 'text-emerald-400'
                        }`}>
                          {score}/100
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                          isFraud
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        }`}>
                          {isFraud ? <ShieldAlert className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                          {isFraud ? 'FLAGGED' : 'CLEARED'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => setSelectedTxn(txn)}
                          className="px-2.5 py-1 rounded bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/30 font-medium inline-flex items-center gap-1 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" /> Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    No transactions match your current search and filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 border-t border-brand-border flex items-center justify-between text-xs text-slate-400">
          <div>Page {page + 1}</div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="p-1.5 rounded-lg bg-brand-slate hover:bg-brand-border disabled:opacity-40 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={transactions.length < limit}
              className="p-1.5 rounded-lg bg-brand-slate hover:bg-brand-border disabled:opacity-40 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Transaction Details Modal Drawer */}
      {selectedTxn && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-2xl rounded-2xl border border-brand-border p-6 max-h-[90vh] overflow-y-auto space-y-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-brand-border">
              <div>
                <h3 className="text-base font-bold text-white">Transaction Intelligence Report</h3>
                <p className="text-xs font-mono text-slate-400 mt-0.5">{selectedTxn.transaction_id}</p>
              </div>
              <button
                onClick={() => setSelectedTxn(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-brand-slate transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Basic Financial Fields */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-brand-darkest/60 border border-brand-border">
                <span className="text-slate-400">Type:</span>
                <div className="font-bold text-white mt-0.5 font-mono">{selectedTxn.type}</div>
              </div>
              <div className="p-3 rounded-lg bg-brand-darkest/60 border border-brand-border">
                <span className="text-slate-400">Amount:</span>
                <div className="font-bold text-white mt-0.5 font-mono">${selectedTxn.amount.toLocaleString()}</div>
              </div>
              <div className="p-3 rounded-lg bg-brand-darkest/60 border border-brand-border">
                <span className="text-slate-400">Risk Score:</span>
                <div className={`font-bold mt-0.5 font-mono ${
                  selectedTxn.prediction?.risk_score > 70 ? 'text-rose-400' : 'text-emerald-400'
                }`}>
                  {selectedTxn.prediction?.risk_score ?? 0}/100
                </div>
              </div>
              <div className="p-3 rounded-lg bg-brand-darkest/60 border border-brand-border">
                <span className="text-slate-400">Step (Hour):</span>
                <div className="font-bold text-white mt-0.5 font-mono">{selectedTxn.step}</div>
              </div>
            </div>

            {/* Balances */}
            <div className="p-4 rounded-xl bg-brand-darkest/60 border border-brand-border space-y-2 text-xs">
              <div className="font-semibold text-slate-300 uppercase tracking-wider">Account Balance Breakdown</div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-slate-400">Origin Account ({selectedTxn.name_orig}):</div>
                  <div className="font-mono text-slate-300">
                    Old: ${selectedTxn.oldbalance_org.toLocaleString()} &rarr; New: ${selectedTxn.newbalance_orig.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Destination Account ({selectedTxn.name_dest}):</div>
                  <div className="font-mono text-slate-300">
                    Old: ${selectedTxn.oldbalance_dest.toLocaleString()} &rarr; New: ${selectedTxn.newbalance_dest.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            {/* Model Rationale */}
            {selectedTxn.prediction && (
              <div className="space-y-4">
                <div>
                  <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-blue-400" />
                    Model Decision Rationale
                  </div>
                  <p className="text-xs text-slate-300 bg-brand-darkest/60 p-3 rounded-lg border border-brand-border leading-relaxed">
                    {selectedTxn.prediction.summary_rationale}
                  </p>
                </div>

                {/* SHAP Factors */}
                {selectedTxn.prediction.top_contributing_features?.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2.5">
                      SHAP Feature Impact Attribution
                    </div>
                    <div className="space-y-2">
                      {selectedTxn.prediction.top_contributing_features.map((feat, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-brand-darkest/60 border border-brand-border text-xs flex items-center justify-between">
                          <div>
                            <span className="font-medium text-slate-200">{feat.display_name}</span>
                            <p className="text-[11px] text-slate-400 mt-0.5">{feat.explanation}</p>
                          </div>
                          <span className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded shrink-0 ml-3 ${
                            feat.shap_value > 0 ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'
                          }`}>
                            {feat.shap_value > 0 ? `+${feat.shap_value.toFixed(4)}` : feat.shap_value.toFixed(4)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
