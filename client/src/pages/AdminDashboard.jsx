import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminDashboard, getAllFDRs, updateFDRStatus, flagFDR, unflagFDR } from '../api';
import StatusBadge from '../components/StatusBadge';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const STATUS_COLORS = {
  submitted: '#3B82F6',
  under_review: '#F59E0B',
  approved: '#10B981',
  refund_initiated: '#8B5CF6',
  refunded: '#6366F1',
  rejected: '#EF4444',
};

const VALIDITY_CHART_COLORS = {
  Active: '#10B981',
  'Expiring Soon': '#F59E0B',
  Matured: '#EF4444',
  Flagged: '#DC2626',
};

const statusOptions = {
  submitted: ['under_review', 'rejected'],
  under_review: ['approved', 'rejected'],
  approved: ['refund_initiated'],
  refund_initiated: ['refunded'],
};

const validityColor = {
  active: 'bg-green-100 text-green-700',
  expiring: 'bg-orange-100 text-orange-700',
  matured: 'bg-red-100 text-red-700',
  pending_verification: 'bg-blue-100 text-blue-700',
  released: 'bg-gray-100 text-gray-600',
  refund_initiated: 'bg-purple-100 text-purple-700',
  rejected: 'bg-red-100 text-red-700',
};

export default function AdminDashboard() {
  const [dashData, setDashData] = useState(null);
  const [fdrs, setFdrs] = useState([]);
  const [filters, setFilters] = useState({ status: '', region: '', search: '', validity: '' });
  const [modal, setModal] = useState(null);
  const [flagModal, setFlagModal] = useState(null);
  const [actionForm, setActionForm] = useState({ status: '', remarks: '', rejection_reason: '' });
  const [flagReason, setFlagReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('dashboard');

  const loadDashboard = () => getAdminDashboard().then(r => setDashData(r.data));
  const loadFDRs = () => getAllFDRs(filters).then(r => setFdrs(r.data));

  useEffect(() => { loadDashboard(); }, []);
  useEffect(() => { if (tab === 'fdrs') loadFDRs(); }, [tab, filters]);

  const handleStatusUpdate = async () => {
    if (!actionForm.status) return;
    setLoading(true);
    try {
      await updateFDRStatus(modal.id, actionForm);
      setModal(null);
      setActionForm({ status: '', remarks: '', rejection_reason: '' });
      loadFDRs(); loadDashboard();
    } catch (err) { alert(err.response?.data?.message || 'Failed.'); }
    finally { setLoading(false); }
  };

  const handleFlag = async () => {
    if (!flagReason) return;
    await flagFDR(flagModal.id, { flag_reason: flagReason });
    setFlagModal(null); setFlagReason('');
    loadFDRs();
  };

  const handleUnflag = async (id) => {
    await unflagFDR(id);
    loadFDRs();
  };

  const stats = dashData?.stats;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-1">Admin Dashboard</h1>
        <p className="text-gray-500 text-sm mb-5">AICTE Security Deposit / FDR Management</p>

        <div className="flex gap-3 mb-6 border-b">
          {['dashboard', 'fdrs'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`pb-2 px-1 text-sm font-semibold border-b-2 -mb-px transition
                ${tab === t ? 'border-blue-900 text-blue-900' : 'border-transparent text-gray-400 hover:text-gray-600'}`}>
              {t === 'dashboard' ? 'Overview' : 'All FDR Submissions'}
            </button>
          ))}
          <Link to="/reports"
            className="pb-2 px-1 text-sm font-semibold border-b-2 border-transparent text-gray-400 hover:text-gray-600 -mb-px transition ml-1">
            Reports
          </Link>
        </div>

        {tab === 'dashboard' && stats && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-5">
              {[
                { label: 'Total', value: stats.total, color: 'text-gray-800' },
                { label: 'Pending Review', value: parseInt(stats.submitted) + parseInt(stats.under_review), color: 'text-blue-600' },
                { label: 'Approved', value: stats.approved, color: 'text-green-600' },
                { label: 'Expiring Soon', value: stats.expiring_soon, color: 'text-orange-600' },
                { label: 'Matured', value: stats.matured, color: 'text-red-600' },
                { label: 'Flagged', value: stats.flagged, color: 'text-red-700 font-bold' },
              ].map(s => (
                <div key={s.label} className={`bg-white rounded-xl border shadow-sm p-4 text-center
                  ${parseInt(s.value) > 0 && (s.label === 'Flagged' || s.label === 'Matured') ? 'border-red-200 bg-red-50' : ''}
                  ${parseInt(s.value) > 0 && s.label === 'Expiring Soon' ? 'border-orange-200 bg-orange-50' : ''}`}>
                  <p className="text-xs text-gray-400 mb-1">{s.label}</p>
                  <p className={`text-2xl font-bold ${s.color}`}>{s.value || 0}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 mb-5">
              <div className="bg-white rounded-xl border shadow-sm p-4">
                <p className="text-sm text-gray-500">Total Approved Amount</p>
                <p className="text-2xl font-bold text-green-600 mt-1">₹{parseFloat(stats.total_approved_amount || 0).toLocaleString()}</p>
              </div>
              <div className="bg-white rounded-xl border shadow-sm p-4">
                <p className="text-sm text-gray-500">Total Refunded Amount</p>
                <p className="text-2xl font-bold text-purple-600 mt-1">₹{parseFloat(stats.total_refunded_amount || 0).toLocaleString()}</p>
              </div>
            </div>

            {parseInt(stats.total) > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                <div className="bg-white rounded-xl border shadow-sm p-5">
                  <p className="text-sm font-semibold text-gray-600 mb-3">Status Distribution</p>
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Submitted', value: parseInt(stats.submitted) || 0 },
                          { name: 'Under Review', value: parseInt(stats.under_review) || 0 },
                          { name: 'Approved', value: parseInt(stats.approved) || 0 },
                          { name: 'Refund Initiated', value: parseInt(stats.refund_initiated) || 0 },
                          { name: 'Refunded', value: parseInt(stats.refunded) || 0 },
                          { name: 'Rejected', value: parseInt(stats.rejected) || 0 },
                        ].filter(d => d.value > 0)}
                        cx="50%" cy="50%" innerRadius={50} outerRadius={85}
                        paddingAngle={3} dataKey="value"
                      >
                        {Object.values(STATUS_COLORS).map((color, i) => (
                          <Cell key={i} fill={color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [value, 'FDRs']} />
                      <Legend iconType="circle" iconSize={8}
                        wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="bg-white rounded-xl border shadow-sm p-5">
                  <p className="text-sm font-semibold text-gray-600 mb-3">Attention Required</p>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart
                      data={[
                        { name: 'Active', value: Math.max(0, parseInt(stats.approved) - parseInt(stats.expiring_soon || 0) - parseInt(stats.matured || 0)) },
                        { name: 'Expiring Soon', value: parseInt(stats.expiring_soon) || 0 },
                        { name: 'Matured', value: parseInt(stats.matured) || 0 },
                        { name: 'Flagged', value: parseInt(stats.flagged) || 0 },
                      ]}
                      layout="vertical" margin={{ left: 10, right: 20 }}
                    >
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                      <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value) => [value, 'FDRs']} />
                      <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={28}>
                        {['Active', 'Expiring Soon', 'Matured', 'Flagged'].map(name => (
                          <Cell key={name} fill={VALIDITY_CHART_COLORS[name]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {dashData.expiringFDRs?.length > 0 && (
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-5 mb-4">
                <p className="text-sm font-semibold text-orange-700 mb-3">⚠ FDRs Expiring Within 30 Days</p>
                <div className="space-y-2">
                  {dashData.expiringFDRs.map((f, i) => (
                    <Link to={`/fdr/${f.id}`} key={i}
                      className="flex items-center justify-between py-2 border-b border-orange-100 last:border-0 text-sm hover:bg-orange-100 transition">
                      <div>
                        <span className="font-medium text-gray-800">{f.institution_name}</span>
                        <span className="text-gray-400 ml-2 text-xs">{f.submission_id}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-semibold text-orange-700">{f.days_until_maturity} days left</span>
                        <p className="text-xs text-gray-400">{new Date(f.maturity_date).toLocaleDateString()}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {dashData.maturedFDRs?.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-5 mb-4">
                <p className="text-sm font-semibold text-red-700 mb-3">🔴 Matured FDRs — Action Required</p>
                <div className="space-y-2">
                  {dashData.maturedFDRs.map((f, i) => (
                    <Link to={`/fdr/${f.id}`} key={i}
                      className="flex items-center justify-between py-2 border-b border-red-100 last:border-0 text-sm hover:bg-red-100 transition">
                      <div>
                        <span className="font-medium text-gray-800">{f.institution_name}</span>
                        <span className="text-gray-400 ml-2 text-xs">{f.submission_id}</span>
                      </div>
                      <span className="text-xs font-semibold text-red-600">{f.days_overdue} days overdue</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {dashData.pendingVerification?.length > 0 && (
              <div className="bg-white border rounded-xl p-5 mb-4">
                <p className="text-sm font-semibold text-gray-700 mb-3">🔔 Pending Verification</p>
                <div className="space-y-2">
                  {dashData.pendingVerification.map((f, i) => (
                    <Link to={`/fdr/${f.id}`} key={i}
                      className="flex items-center justify-between py-2 border-b last:border-0 text-sm hover:bg-gray-50 transition">
                      <div>
                        <span className="font-medium text-gray-800">{f.institution_name}</span>
                        <span className="text-gray-400 ml-2 text-xs">{f.submission_id}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={f.status} />
                        <span className="text-xs text-gray-500">{f.days_pending} days waiting</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-xl border shadow-sm p-5">
              <p className="text-sm font-semibold text-gray-600 mb-3">Recent Activity</p>
              {dashData.recentActivity?.map((r, i) => (
                <div key={i} className="flex items-center justify-between text-sm py-2 border-b last:border-0">
                  <span className="font-medium text-gray-800">{r.institution_name}</span>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={r.status} />
                    <span className="text-xs text-gray-400">{new Date(r.updated_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'fdrs' && (
          <>
            <div className="bg-white rounded-xl border shadow-sm p-4 mb-4 flex gap-3 flex-wrap items-center">
              <input placeholder="Search institution, AICTE ID, submission ID..."
                value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm flex-1 min-w-48 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All Statuses</option>
                {['submitted','under_review','approved','refund_initiated','refunded','rejected'].map(s => (
                  <option key={s} value={s}>{s.replace('_',' ')}</option>
                ))}
              </select>
              <select value={filters.validity} onChange={e => setFilters({ ...filters, validity: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All Validity</option>
                <option value="expiring">Expiring Soon</option>
                <option value="matured">Matured</option>
                <option value="flagged">Flagged</option>
              </select>
              <select value={filters.region} onChange={e => setFilters({ ...filters, region: e.target.value })}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All Regions</option>
                {['North','South','East','West','Central','North-East'].map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            <div className="space-y-3">
              {fdrs.length === 0
                ? <div className="text-center text-gray-400 py-12">No FDR submissions found.</div>
                : fdrs.map(fdr => (
                  <div key={fdr.id} className={`bg-white rounded-xl border shadow-sm p-5
                    ${fdr.is_flagged ? 'border-l-4 border-l-red-400' : ''}
                    ${fdr.validity_status === 'expiring' ? 'border-l-4 border-l-orange-400' : ''}
                    ${fdr.validity_status === 'matured' ? 'border-l-4 border-l-red-600' : ''}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-gray-800">{fdr.institution_name}</p>
                          {fdr.is_flagged && (
                            <span className="text-xs bg-red-100 text-red-700 font-semibold px-2 py-0.5 rounded-full">⚑ Flagged</span>
                          )}
                          {fdr.renewal_of && (
                            <span className="text-xs bg-blue-100 text-blue-700 font-semibold px-2 py-0.5 rounded-full">Renewal</span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 mt-0.5">
                          AICTE ID: {fdr.aicte_id} | {fdr.submission_id} | {fdr.bank_name}
                        </p>
                        {fdr.flag_reason && <p className="text-xs text-red-500 mt-0.5">Flag: {fdr.flag_reason}</p>}
                        {fdr.maturity_date && (
                          <p className={`text-xs mt-0.5 ${fdr.validity_status === 'matured' ? 'text-red-600 font-semibold' : fdr.validity_status === 'expiring' ? 'text-orange-600' : 'text-gray-400'}`}>
                            Maturity: {new Date(fdr.maturity_date).toLocaleDateString()}
                            {fdr.validity_status === 'matured' ? ' — MATURED' : fdr.validity_status === 'expiring' ? ' — EXPIRING SOON' : ''}
                          </p>
                        )}
                      </div>
                      <div className="text-right flex flex-col items-end gap-2">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={fdr.status} />
                          {fdr.validity_status && !['pending_verification','rejected','refund_initiated','released'].includes(fdr.validity_status) && (
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${validityColor[fdr.validity_status]}`}>
                              {fdr.validity_status}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-bold text-gray-700">₹{parseFloat(fdr.deposit_amount).toLocaleString()}</p>
                        <div className="flex gap-2 flex-wrap justify-end">
                          <Link to={`/fdr/${fdr.id}`}
                            className="text-xs text-blue-700 border border-blue-200 px-3 py-1 rounded-lg hover:bg-blue-50 transition">
                            View
                          </Link>
                          {statusOptions[fdr.status] && (
                            <button onClick={() => { setModal(fdr); setActionForm({ status: '', remarks: '', rejection_reason: '' }); }}
                              className="text-xs bg-blue-900 text-white px-3 py-1 rounded-lg hover:bg-blue-800 transition">
                              Update Status
                            </button>
                          )}
                          {!fdr.is_flagged ? (
                            <button onClick={() => { setFlagModal(fdr); setFlagReason(''); }}
                              className="text-xs bg-red-100 text-red-700 px-3 py-1 rounded-lg hover:bg-red-200 transition">
                              Flag
                            </button>
                          ) : (
                            <button onClick={() => handleUnflag(fdr.id)}
                              className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-lg hover:bg-gray-200 transition">
                              Unflag
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
            <h2 className="text-lg font-bold text-gray-800 mb-1">Update FDR Status</h2>
            <p className="text-sm text-gray-500 mb-4">{modal.submission_id} — {modal.institution_name}</p>
            <div className="space-y-4">
              <select value={actionForm.status} onChange={e => setActionForm(p => ({ ...p, status: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Select new status</option>
                {(statusOptions[modal.status] || []).map(s => (
                  <option key={s} value={s}>{s.replace('_',' ')}</option>
                ))}
              </select>
              {actionForm.status === 'rejected' && (
                <textarea value={actionForm.rejection_reason}
                  onChange={e => setActionForm(p => ({ ...p, rejection_reason: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3} placeholder="Rejection reason *" />
              )}
              <textarea value={actionForm.remarks}
                onChange={e => setActionForm(p => ({ ...p, remarks: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={2} placeholder="Remarks (optional)" />
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={handleStatusUpdate} disabled={loading || !actionForm.status}
                className="flex-1 bg-blue-900 text-white py-2 rounded-lg font-semibold hover:bg-blue-800 transition disabled:opacity-50">
                {loading ? 'Updating...' : 'Confirm'}
              </button>
              <button onClick={() => setModal(null)}
                className="flex-1 border border-gray-300 text-gray-600 py-2 rounded-lg font-semibold hover:bg-gray-50 transition">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {flagModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
            <h2 className="text-lg font-bold text-gray-800 mb-1">Flag FDR for Discrepancy</h2>
            <p className="text-sm text-gray-500 mb-4">{flagModal.submission_id} — {flagModal.institution_name}</p>
            <textarea value={flagReason} onChange={e => setFlagReason(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-400"
              rows={3} placeholder="Reason for flagging (e.g. amount mismatch, missing document, incorrect bank details)..." />
            <div className="flex gap-3 mt-4">
              <button onClick={handleFlag} disabled={!flagReason}
                className="flex-1 bg-red-600 text-white py-2 rounded-lg font-semibold hover:bg-red-700 transition disabled:opacity-50">
                Flag FDR
              </button>
              <button onClick={() => setFlagModal(null)}
                className="flex-1 border border-gray-300 text-gray-600 py-2 rounded-lg font-semibold hover:bg-gray-50 transition">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
