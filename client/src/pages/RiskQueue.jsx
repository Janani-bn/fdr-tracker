import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getRiskQueue } from '../api';

const LEVEL_CONFIG = {
  high: {
    label: 'High Risk',
    bg: 'bg-red-100',
    text: 'text-red-700',
    border: 'border-red-200',
    barColor: 'bg-red-500',
    dot: 'bg-red-500',
    leftBorder: 'border-l-red-500',
    headerBg: 'bg-red-50',
  },
  medium: {
    label: 'Medium Risk',
    bg: 'bg-amber-100',
    text: 'text-amber-700',
    border: 'border-amber-200',
    barColor: 'bg-amber-400',
    dot: 'bg-amber-400',
    leftBorder: 'border-l-amber-400',
    headerBg: 'bg-amber-50',
  },
  low: {
    label: 'Low Risk',
    bg: 'bg-emerald-100',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    barColor: 'bg-emerald-400',
    dot: 'bg-emerald-400',
    leftBorder: 'border-l-emerald-400',
    headerBg: 'bg-emerald-50',
  },
};

function RiskScoreBar({ score }) {
  const pct = Math.min(score, 100);
  const color = score >= 61 ? 'bg-red-500' : score >= 31 ? 'bg-amber-400' : 'bg-emerald-400';
  return (
    <div className="flex items-center gap-2">
      <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-bold text-gray-600 tabular-nums">{score}</span>
    </div>
  );
}

export default function RiskQueue() {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    getRiskQueue()
      .then(r => setQueue(r.data))
      .finally(() => setLoading(false));
  }, []);

  const counts = {
    all: queue.length,
    high: queue.filter(x => x.level === 'high').length,
    medium: queue.filter(x => x.level === 'medium').length,
    low: queue.filter(x => x.level === 'low').length,
  };

  const visible = filter === 'all' ? queue : queue.filter(x => x.level === filter);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-gray-50 to-blue-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-900 via-blue-900 to-indigo-800 px-6 py-8">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-3 mb-1">
            <Link to="/admin" className="text-blue-300 hover:text-white transition-colors text-sm">
              ← Admin
            </Link>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Risk Queue</h1>
          <p className="text-blue-200 text-sm mt-1">FDRs ranked by combined risk score — highest priority first</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 mt-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { key: 'all', label: 'All Active FDRs', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
            { key: 'high', label: 'High Risk', color: 'bg-red-50 text-red-700 border-red-200' },
            { key: 'medium', label: 'Medium Risk', color: 'bg-amber-50 text-amber-700 border-amber-200' },
            { key: 'low', label: 'Low Risk', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
          ].map(c => (
            <button key={c.key} onClick={() => setFilter(c.key)}
              className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${c.color}
                ${filter === c.key ? 'ring-2 ring-offset-1 ring-indigo-400 shadow-md' : 'shadow-sm'}`}>
              <p className="text-2xl font-bold">{counts[c.key]}</p>
              <p className="text-xs font-semibold mt-0.5 opacity-80">{c.label}</p>
            </button>
          ))}
        </div>

        {/* Score legend */}
        <div className="bg-white rounded-xl border shadow-sm p-4 mb-5 flex flex-wrap gap-4 text-xs text-gray-600">
          <span className="font-semibold text-gray-500 self-center">Score scale:</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> <b className="text-gray-700">0–30</b> Low Risk</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" /> <b className="text-gray-700">31–60</b> Medium Risk</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" /> <b className="text-gray-700">61+</b> High Risk</span>
          <span className="ml-auto text-gray-400">Score caps at 100 for display only. Scores above 100 indicate multiple compounding factors.</span>
        </div>

        {/* Queue */}
        {loading ? (
          <div className="text-center text-gray-400 py-20">
            <svg className="w-8 h-8 animate-spin mx-auto mb-3 text-indigo-400" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <p className="text-sm">Computing risk scores…</p>
          </div>
        ) : visible.length === 0 ? (
          <div className="text-center text-gray-400 py-20 bg-white rounded-xl border">
            <p className="text-sm">No FDRs in this risk category.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visible.map(({ fdr, score, level, factors }, idx) => {
              const cfg = LEVEL_CONFIG[level];
              const isExpanded = expanded === fdr.id;
              return (
                <div key={fdr.id}
                  className={`bg-white rounded-xl border border-l-4 ${cfg.leftBorder} shadow-sm hover:shadow-md transition-all duration-200`}>
                  <div className="p-5">
                    <div className="flex items-start gap-4">
                      {/* Rank */}
                      <div className="shrink-0 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500 mt-0.5">
                        {idx + 1}
                      </div>

                      {/* Main info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <p className="font-bold text-gray-900">{fdr.institution_name}</p>
                          <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${cfg.bg} ${cfg.text} ${cfg.border}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                            {cfg.label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mb-2">
                          <span className="font-mono">{fdr.aicte_id}</span>
                          <span className="mx-1.5 text-gray-300">|</span>
                          <span className="font-mono">{fdr.submission_id}</span>
                          <span className="mx-1.5 text-gray-300">|</span>
                          {fdr.bank_name}
                        </p>
                        <RiskScoreBar score={score} />

                        {/* Top factor preview */}
                        {factors.length > 0 && (
                          <p className="text-xs text-gray-500 mt-2">
                            <span className="font-semibold text-gray-600">Primary signal:</span> {factors[0].label}
                            {factors.length > 1 && (
                              <span className="ml-1 text-gray-400">+{factors.length - 1} more</span>
                            )}
                          </p>
                        )}
                      </div>

                      {/* Right side */}
                      <div className="shrink-0 flex flex-col items-end gap-2">
                        <p className="text-base font-bold text-gray-800">₹{parseFloat(fdr.deposit_amount).toLocaleString('en-IN')}</p>
                        <div className="flex gap-2">
                          <button onClick={() => setExpanded(isExpanded ? null : fdr.id)}
                            className="text-xs font-medium text-indigo-600 border border-indigo-200 px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition-colors">
                            {isExpanded ? 'Hide' : 'Explain'}
                          </button>
                          <Link to={`/fdr/${fdr.id}`}
                            className="text-xs font-medium bg-indigo-600 text-white px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition-colors">
                            Review
                          </Link>
                        </div>
                      </div>
                    </div>

                    {/* Expanded factors */}
                    {isExpanded && (
                      <div className={`mt-4 pt-4 border-t border-gray-100 rounded-xl ${cfg.headerBg} -mx-5 -mb-5 px-5 pb-5`}>
                        <p className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-3">Contributing Risk Factors</p>
                        {factors.length === 0 ? (
                          <p className="text-sm text-gray-400">No risk signals detected for this FDR.</p>
                        ) : (
                          <div className="space-y-2">
                            {factors.map(f => (
                              <div key={f.key} className="flex items-start gap-3 bg-white rounded-lg p-3 border border-gray-100 shadow-sm">
                                <div className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${cfg.bg}`}>
                                  <svg className={`w-3 h-3 ${cfg.text}`} fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                  </svg>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-sm font-semibold text-gray-800">{f.label}</p>
                                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ${cfg.bg} ${cfg.text}`}>
                                      +{f.points} pts
                                    </span>
                                  </div>
                                  <p className="text-xs text-gray-500 mt-0.5">{f.detail}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-200">
                          <span className="text-xs font-semibold text-gray-500">Total Risk Score</span>
                          <span className={`text-sm font-bold ${cfg.text}`}>{score} / 100+</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
