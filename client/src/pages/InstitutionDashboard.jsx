import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMyFDRs, getNotifications } from '../api';
import StatusBadge from '../components/StatusBadge';

const STATUSES = ['submitted', 'under_review', 'approved', 'refund_initiated', 'refunded', 'rejected'];

function StatTile({ label, value, note, color }) {
  return (
    <div className="bg-white rounded border border-gray-200 p-4" style={{ borderTopWidth: '3px', borderTopColor: color }}>
      <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">{label}</p>
      <p className="text-2xl font-bold mt-1" style={{ color: '#1b3a75' }}>{value}</p>
      {note && <p className="text-xs text-gray-400 mt-0.5">{note}</p>}
    </div>
  );
}

function FilterPill({ label, count, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors border
        ${active
          ? 'text-white border-transparent'
          : 'bg-white text-gray-600 border-gray-200 hover:border-gray-400'}`}
      style={active ? { background: '#1b3a75', borderColor: '#1b3a75' } : {}}
    >
      {label}
      {count !== undefined && (
        <span className={`ml-1.5 ${active ? 'text-white/70' : 'text-gray-400'}`}>{count}</span>
      )}
    </button>
  );
}

export default function InstitutionDashboard() {
  const { user } = useAuth();
  const [fdrs, setFdrs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getMyFDRs(),
      getNotifications().catch(() => ({ data: [] })),
    ]).then(([fdrRes, notifRes]) => {
      setFdrs(fdrRes.data);
      setNotifications(notifRes.data);
    }).finally(() => setLoading(false));
  }, []);

  const filtered = filter ? fdrs.filter(f => f.status === filter) : fdrs;

  const counts = STATUSES.reduce((acc, s) => {
    acc[s] = fdrs.filter(f => f.status === s).length;
    return acc;
  }, {});

  const totalAmount = fdrs.reduce((sum, f) => sum + parseFloat(f.deposit_amount || 0), 0);
  const pendingCount = (counts.submitted || 0) + (counts.under_review || 0);

  return (
    <div className="max-w-screen-xl mx-auto px-6 py-6">

      {/* Breadcrumb */}
      <nav className="text-xs text-gray-500 mb-4">
        <span>Home</span>
        <span className="mx-1.5">/</span>
        <span className="font-medium" style={{ color: '#1b3a75' }}>Dashboard</span>
      </nav>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32">
          <div className="w-7 h-7 border-4 border-gray-200 border-t-[#1b3a75] rounded-full animate-spin motion-reduce:animate-none" />
          <p className="text-gray-400 mt-3 text-sm">Loading your FDRs…</p>
        </div>
      ) : (
        <div className="space-y-6">

          {/* ── Overview card ──────────────────────────────────────────── */}
          <div className="bg-white rounded border border-gray-200 overflow-hidden">
            <div className="px-5 py-3 flex items-center justify-between" style={{ background: '#1b3a75' }}>
              <h2 className="text-sm font-bold text-white tracking-wide uppercase">Overview</h2>
              {user && (
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.6)' }}>
                  Welcome, {user.name.split(' ')[0]}
                </span>
              )}
            </div>
            <div className="p-4 grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatTile label="Total FDRs" value={fdrs.length} note="All submissions" color="#1b3a75" />
              <StatTile label="Approved" value={counts.approved || 0} note="Active FDRs" color="#16a34a" />
              <StatTile label="Pending Review" value={pendingCount} note="Awaiting action" color="#f2b01e" />
              <StatTile
                label="Total Amount"
                value={`₹${totalAmount.toLocaleString('en-IN')}`}
                note="Across all FDRs"
                color="#6b7280"
              />
            </div>
          </div>

          {/* ── FDR Records card ───────────────────────────────────────── */}
          <div className="bg-white rounded border border-gray-200 overflow-hidden">
            <div className="px-5 py-3 flex items-center justify-between" style={{ background: '#1b3a75' }}>
              <h2 className="text-sm font-bold text-white tracking-wide uppercase">FDR Records</h2>
              <Link
                to="/submit"
                className="text-xs font-bold px-3 py-1.5 rounded transition-colors"
                style={{ background: '#f2b01e', color: '#14305f' }}
              >
                + Submit New FDR
              </Link>
            </div>

            {/* Filter pills */}
            <div className="px-4 pt-4 pb-3 flex gap-2 flex-wrap items-center border-b border-gray-100">
              <FilterPill label="All" count={fdrs.length} active={!filter} onClick={() => setFilter('')} />
              {STATUSES.map(s => counts[s] > 0 && (
                <FilterPill
                  key={s}
                  label={s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                  count={counts[s]}
                  active={filter === s}
                  onClick={() => setFilter(s)}
                />
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <svg className="w-10 h-10 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-sm font-medium text-gray-500">
                  {filter ? 'No FDRs match this filter' : 'No FDR submissions yet'}
                </p>
                {!filter && (
                  <Link to="/submit" className="mt-3 text-sm font-semibold hover:underline" style={{ color: '#1b3a75' }}>
                    Submit your first FDR →
                  </Link>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ background: '#1b3a75' }}>
                      {['Submission ID', 'Bank / Branch', 'Amount', 'Status', 'Submitted', ''].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-white/80">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((fdr, i) => (
                      <tr
                        key={fdr.id}
                        className="border-b border-gray-100 hover:bg-blue-50/30 transition-colors"
                        style={{ background: i % 2 === 1 ? '#f9fafb' : 'white' }}
                      >
                        <td className="px-4 py-3 font-mono text-xs text-gray-700 font-medium">
                          {fdr.submission_id}
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          <span className="font-medium">{fdr.bank_name}</span>
                          {fdr.branch_name && (
                            <span className="text-gray-400 text-xs block">{fdr.branch_name}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-semibold text-gray-800 whitespace-nowrap">
                          ₹{parseFloat(fdr.deposit_amount).toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={fdr.status} />
                        </td>
                        <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">
                          {new Date(fdr.submitted_at).toLocaleDateString('en-IN', {
                            day: '2-digit', month: 'short', year: 'numeric',
                          })}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/fdr/${fdr.id}`}
                            className="text-xs font-semibold hover:underline whitespace-nowrap"
                            style={{ color: '#1b3a75' }}
                          >
                            View →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ── Recent Notifications card ──────────────────────────────── */}
          {notifications.length > 0 && (
            <div className="bg-white rounded border border-gray-200 overflow-hidden">
              <div className="px-5 py-3 flex items-center justify-between" style={{ background: '#1b3a75' }}>
                <h2 className="text-sm font-bold text-white tracking-wide uppercase">Recent Notifications</h2>
                <Link
                  to="/notifications"
                  className="text-xs font-medium hover:underline"
                  style={{ color: '#f2b01e' }}
                >
                  View all
                </Link>
              </div>
              <ul>
                {notifications.slice(0, 5).map((n, i) => (
                  <li
                    key={n.id}
                    className={`flex items-start gap-3 px-5 py-3 border-b border-gray-50 last:border-0
                      ${!n.is_read ? 'bg-blue-50/40' : i % 2 === 1 ? 'bg-gray-50/60' : ''}`}
                  >
                    <span
                      className="mt-1.5 w-2 h-2 rounded-full shrink-0"
                      style={{ background: !n.is_read ? '#f2b01e' : '#d1d5db' }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm leading-snug ${!n.is_read ? 'font-medium text-gray-800' : 'text-gray-600'}`}>
                        {n.message}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {new Date(n.created_at).toLocaleString('en-IN', {
                          day: '2-digit', month: 'short', year: 'numeric',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
