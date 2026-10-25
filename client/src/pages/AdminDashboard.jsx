import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAdminDashboard, getAllFDRs, updateFDRStatus, flagFDR, unflagFDR, getRiskQueue } from '../api';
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
  active: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
  expiring: 'bg-amber-100 text-amber-700 border border-amber-200',
  matured: 'bg-red-100 text-red-700 border border-red-200',
  pending_verification: 'bg-blue-100 text-blue-700 border border-blue-200',
  released: 'bg-gray-100 text-gray-600 border border-gray-200',
  refund_initiated: 'bg-purple-100 text-purple-700 border border-purple-200',
  rejected: 'bg-red-100 text-red-700 border border-red-200',
};

const StatusIcon = ({ type }) => {
  const icons = {
    total: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>,
    pending: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    approved: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    expiring: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>,
    matured: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    flagged: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" /></svg>,
  };
  return icons[type] || icons.total;
};

const STATUS_UPDATE_ROLES = ['aicte_admin', 'approver', 'super_admin'];

export default function AdminDashboard() {
  const { user } = useAuth();
  const [dashData, setDashData] = useState(null);
  const [fdrs, setFdrs] = useState([]);
  const [filters, setFilters] = useState({ status: '', region: '', search: '', validity: '' });
  const [modal, setModal] = useState(null);
  const [flagModal, setFlagModal] = useState(null);
  const [actionForm, setActionForm] = useState({ status: '', remarks: '', rejection_reason: '' });
  const [flagReason, setFlagReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('dashboard');
  const [highRiskCount, setHighRiskCount] = useState(null);

  const loadDashboard = () => getAdminDashboard().then(r => setDashData(r.data));
  const loadFDRs = () => getAllFDRs(filters).then(r => setFdrs(r.data));

  useEffect(() => { loadDashboard(); }, []);
  useEffect(() => { if (tab === 'fdrs') loadFDRs(); }, [tab, filters]);
  useEffect(() => {
    getRiskQueue().then(r => {
      setHighRiskCount(r.data.filter(x => x.level === 'high').length);
    }).catch(() => {});
  }, []);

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

  const tabItems = [
    { key: 'dashboard', label: 'Overview', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg> },
    { key: 'fdrs', label: 'All FDR Submissions', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg> },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-gray-50 to-blue-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-900 via-blue-900 to-indigo-800 px-6 py-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-white tracking-tight">Admin Dashboard</h1>
          <p className="text-blue-200 text-sm mt-1">AICTE Security Deposit / FDR Management</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 mt-6">
        {/* Tab Bar */}
        <div className="flex items-center gap-6 mb-6 border-b border-gray-200">
          {tabItems.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-1 pb-3 text-sm font-semibold border-b-2 -mb-px transition-all duration-200
                ${tab === t.key
                  ? 'border-indigo-600 text-indigo-900'
                  : 'border-transparent text-gray-400 hover:text-gray-600 hover:border-gray-300'}`}>
              {t.icon}
              {t.label}
            </button>
          ))}
          <Link to="/reports"
            className="flex items-center gap-2 px-1 pb-3 text-sm font-semibold border-b-2 -mb-px border-transparent text-gray-400 hover:text-gray-600 hover:border-gray-300 transition-all duration-200">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
            Reports
          </Link>
          <Link to="/admin/risk-queue"
            className="flex items-center gap-2 px-1 pb-3 text-sm font-semibold border-b-2 -mb-px border-transparent text-red-500 hover:text-red-700 hover:border-red-400 transition-all duration-200">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
            Risk Queue
          </Link>
        </div>

        {/* Dashboard Overview Tab */}
        {tab === 'dashboard' && stats && (
          <>
            {/* Risk Queue Banner */}
            {highRiskCount > 0 && (
              <Link to="/admin/risk-queue"
                className="flex items-center justify-between bg-red-50 border border-red-200 border-l-4 border-l-red-500 rounded-xl px-5 py-4 mb-5 hover:bg-red-100 transition-colors group shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-red-100 rounded-lg flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-red-800">
                      {highRiskCount} FDR{highRiskCount > 1 ? 's' : ''} flagged as High Risk
                    </p>
                    <p className="text-xs text-red-600">Combined risk scoring detected bank mismatches, missing documents or overdue verifications</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-red-700 border border-red-300 px-3 py-1.5 rounded-lg bg-white group-hover:bg-red-50 transition-colors shrink-0">
                  View Risk Queue →
                </span>
              </Link>
            )}
            {/* Stat Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
              {[
                { label: 'Total FDRs', value: stats.total, icon: 'total', border: 'border-l-indigo-500', bg: 'bg-white', iconBg: 'bg-indigo-50 text-indigo-600' },
                { label: 'Pending Review', value: parseInt(stats.submitted) + parseInt(stats.under_review), icon: 'pending', border: 'border-l-blue-500', bg: 'bg-white', iconBg: 'bg-blue-50 text-blue-600' },
                { label: 'Approved', value: stats.approved, icon: 'approved', border: 'border-l-emerald-500', bg: 'bg-white', iconBg: 'bg-emerald-50 text-emerald-600' },
                { label: 'Expiring Soon', value: stats.expiring_soon, icon: 'expiring', border: 'border-l-amber-500', bg: parseInt(stats.expiring_soon) > 0 ? 'bg-amber-50' : 'bg-white', iconBg: 'bg-amber-50 text-amber-600' },
                { label: 'Matured', value: stats.matured, icon: 'matured', border: 'border-l-red-500', bg: parseInt(stats.matured) > 0 ? 'bg-red-50' : 'bg-white', iconBg: 'bg-red-50 text-red-600' },
                { label: 'Flagged', value: stats.flagged, icon: 'flagged', border: 'border-l-rose-600', bg: parseInt(stats.flagged) > 0 ? 'bg-rose-50' : 'bg-white', iconBg: 'bg-rose-50 text-rose-600' },
              ].map(s => (
                <div key={s.label} className={`${s.bg} rounded-xl border border-l-4 ${s.border} shadow-sm p-4 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className={`w-9 h-9 rounded-lg ${s.iconBg} flex items-center justify-center`}>
                      <StatusIcon type={s.icon} />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-gray-800">{s.value || 0}</p>
                  <p className="text-xs text-gray-500 mt-0.5 font-medium">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Amount Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl shadow-md p-5 text-white hover:shadow-lg transition-shadow">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <div>
                    <p className="text-sm text-emerald-100">Total Approved Amount</p>
                    <p className="text-2xl font-bold mt-0.5">₹{parseFloat(stats.total_approved_amount || 0).toLocaleString()}</p>
                  </div>
                </div>
              </div>
              <div className="bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl shadow-md p-5 text-white hover:shadow-lg transition-shadow">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>
                  </div>
                  <div>
                    <p className="text-sm text-purple-100">Total Refunded Amount</p>
                    <p className="text-2xl font-bold mt-0.5">₹{parseFloat(stats.total_refunded_amount || 0).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts */}
            {parseInt(stats.total) > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="bg-white rounded-xl border shadow-sm p-5 hover:shadow-md transition-shadow">
                  <p className="text-sm font-semibold text-gray-700 mb-3">Status Distribution</p>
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

                <div className="bg-white rounded-xl border shadow-sm p-5 hover:shadow-md transition-shadow">
                  <p className="text-sm font-semibold text-gray-700 mb-3">Attention Required</p>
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

            {/* Alert Lists */}
            {dashData.expiringFDRs?.length > 0 && (
              <div className="bg-white rounded-xl border border-l-4 border-l-amber-400 shadow-sm p-5 mb-4 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
                  </div>
                  <p className="text-sm font-bold text-amber-800">FDRs Expiring Within 30 Days</p>
                  <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold ml-auto">{dashData.expiringFDRs.length}</span>
                </div>
                <div className="space-y-1">
                  {dashData.expiringFDRs.map((f, i) => (
                    <Link to={`/fdr/${f.id}`} key={i}
                      className="flex items-center justify-between py-2.5 px-3 rounded-lg text-sm hover:bg-amber-50 transition-colors">
                      <div>
                        <span className="font-semibold text-gray-800">{f.institution_name}</span>
                        <span className="text-gray-400 ml-2 text-xs font-mono">{f.submission_id}</span>
                      </div>
                      <div className="text-right flex items-center gap-3">
                        <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2.5 py-1 rounded-full">{f.days_until_maturity}d left</span>
                        <span className="text-xs text-gray-400">{new Date(f.maturity_date).toLocaleDateString()}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {dashData.maturedFDRs?.length > 0 && (
              <div className="bg-white rounded-xl border border-l-4 border-l-red-500 shadow-sm p-5 mb-4 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <p className="text-sm font-bold text-red-800">Matured FDRs — Action Required</p>
                  <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold ml-auto">{dashData.maturedFDRs.length}</span>
                </div>
                <div className="space-y-1">
                  {dashData.maturedFDRs.map((f, i) => (
                    <Link to={`/fdr/${f.id}`} key={i}
                      className="flex items-center justify-between py-2.5 px-3 rounded-lg text-sm hover:bg-red-50 transition-colors">
                      <div>
                        <span className="font-semibold text-gray-800">{f.institution_name}</span>
                        <span className="text-gray-400 ml-2 text-xs font-mono">{f.submission_id}</span>
                      </div>
                      <span className="text-xs font-bold text-red-700 bg-red-100 px-2.5 py-1 rounded-full">{f.days_overdue}d overdue</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {dashData.pendingVerification?.length > 0 && (
              <div className="bg-white rounded-xl border border-l-4 border-l-blue-400 shadow-sm p-5 mb-4 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                  </div>
                  <p className="text-sm font-bold text-blue-800">Pending Verification</p>
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold ml-auto">{dashData.pendingVerification.length}</span>
                </div>
                <div className="space-y-1">
                  {dashData.pendingVerification.map((f, i) => (
                    <Link to={`/fdr/${f.id}`} key={i}
                      className="flex items-center justify-between py-2.5 px-3 rounded-lg text-sm hover:bg-blue-50 transition-colors">
                      <div>
                        <span className="font-semibold text-gray-800">{f.institution_name}</span>
                        <span className="text-gray-400 ml-2 text-xs font-mono">{f.submission_id}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={f.status} />
                        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">{f.days_pending}d waiting</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Activity */}
            <div className="bg-white rounded-xl border shadow-sm p-5 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                  <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <p className="text-sm font-bold text-gray-700">Recent Activity</p>
              </div>
              {dashData.recentActivity?.map((r, i) => (
                <div key={i} className="flex items-center justify-between text-sm py-2.5 px-3 rounded-lg hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0">
                  <span className="font-semibold text-gray-800">{r.institution_name}</span>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={r.status} />
                    <span className="text-xs text-gray-400">{new Date(r.updated_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* FDR List Tab */}
        {tab === 'fdrs' && (
          <>
            {/* Filter Bar */}
            <div className="bg-white rounded-xl border shadow-sm p-4 mb-5 flex gap-3 flex-wrap items-center">
              <div className="relative flex-1 min-w-48">
                <svg className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                <input placeholder="Search institution, AICTE ID, submission ID..."
                  value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-sm bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" />
              </div>
              <select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all appearance-none cursor-pointer">
                <option value="">All Statuses</option>
                {['submitted','under_review','approved','refund_initiated','refunded','rejected'].map(s => (
                  <option key={s} value={s}>{s.replace('_',' ')}</option>
                ))}
              </select>
              <select value={filters.validity} onChange={e => setFilters({ ...filters, validity: e.target.value })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all appearance-none cursor-pointer">
                <option value="">All Validity</option>
                <option value="expiring">Expiring Soon</option>
                <option value="matured">Matured</option>
                <option value="flagged">Flagged</option>
              </select>
              <select value={filters.region} onChange={e => setFilters({ ...filters, region: e.target.value })}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all appearance-none cursor-pointer">
                <option value="">All Regions</option>
                {['North','South','East','West','Central','North-East'].map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            {/* FDR Cards */}
            <div className="space-y-3">
              {fdrs.length === 0
                ? <div className="text-center text-gray-400 py-16 bg-white rounded-xl border">
                    <svg className="w-12 h-12 mx-auto text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    <p className="text-sm">No FDR submissions found.</p>
                  </div>
                : fdrs.map(fdr => (
                  <div key={fdr.id} className={`bg-white rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden
                    ${fdr.is_flagged ? 'border-l-4 border-l-rose-500' : ''}
                    ${!fdr.is_flagged && fdr.validity_status === 'expiring' ? 'border-l-4 border-l-amber-400' : ''}
                    ${!fdr.is_flagged && fdr.validity_status === 'matured' ? 'border-l-4 border-l-red-500' : ''}`}>
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <p className="font-bold text-gray-900 text-base">{fdr.institution_name}</p>
                            {fdr.is_flagged && (
                              <span className="inline-flex items-center gap-1 text-xs bg-rose-100 text-rose-700 font-semibold px-2.5 py-0.5 rounded-full border border-rose-200">
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M3 6a3 3 0 013-3h2.25a3 3 0 013 3v2.25a3 3 0 01-3 3H6a3 3 0 01-3-3V6z" /></svg>
                                Flagged
                              </span>
                            )}
                            {fdr.renewal_of && (
                              <span className="inline-flex items-center gap-1 text-xs bg-sky-100 text-sky-700 font-semibold px-2.5 py-0.5 rounded-full border border-sky-200">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                                Renewal
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-500">
                            <span className="font-mono text-xs text-gray-400">{fdr.aicte_id}</span>
                            <span className="mx-1.5 text-gray-300">|</span>
                            <span className="font-mono text-xs">{fdr.submission_id}</span>
                            <span className="mx-1.5 text-gray-300">|</span>
                            {fdr.bank_name}
                          </p>
                          {fdr.flag_reason && <p className="text-xs text-rose-600 mt-1.5 bg-rose-50 px-2 py-1 rounded-md inline-block">{fdr.flag_reason}</p>}
                          {fdr.maturity_date && (
                            <p className={`text-xs mt-1.5 font-medium ${fdr.validity_status === 'matured' ? 'text-red-600' : fdr.validity_status === 'expiring' ? 'text-amber-600' : 'text-gray-400'}`}>
                              Maturity: {new Date(fdr.maturity_date).toLocaleDateString()}
                              {fdr.validity_status === 'matured' ? ' — MATURED' : fdr.validity_status === 'expiring' ? ' — EXPIRING SOON' : ''}
                            </p>
                          )}
                        </div>
                        <div className="text-right flex flex-col items-end gap-2 shrink-0">
                          <div className="flex items-center gap-2">
                            <StatusBadge status={fdr.status} />
                            {fdr.validity_status && !['pending_verification','rejected','refund_initiated','released'].includes(fdr.validity_status) && (
                              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${validityColor[fdr.validity_status]}`}>
                                {fdr.validity_status}
                              </span>
                            )}
                          </div>
                          <p className="text-base font-bold text-gray-800">₹{parseFloat(fdr.deposit_amount).toLocaleString()}</p>
                          <div className="flex gap-2 flex-wrap justify-end">
                            <Link to={`/fdr/${fdr.id}`}
                              className="text-xs font-medium text-indigo-700 border border-indigo-200 px-3.5 py-1.5 rounded-lg hover:bg-indigo-50 transition-colors">
                              View Details
                            </Link>
                            {statusOptions[fdr.status] && STATUS_UPDATE_ROLES.includes(user?.role) && (
                              <button onClick={() => { setModal(fdr); setActionForm({ status: '', remarks: '', rejection_reason: '' }); }}
                                className="text-xs font-medium bg-indigo-600 text-white px-3.5 py-1.5 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm">
                                Update Status
                              </button>
                            )}
                            {!fdr.is_flagged ? (
                              <button onClick={() => { setFlagModal(fdr); setFlagReason(''); }}
                                className="text-xs font-medium text-rose-600 border border-rose-200 px-3.5 py-1.5 rounded-lg hover:bg-rose-50 transition-colors">
                                Flag
                              </button>
                            ) : (
                              <button onClick={() => handleUnflag(fdr.id)}
                                className="text-xs font-medium text-gray-500 border border-gray-200 px-3.5 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
                                Unflag
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </>
        )}
      </div>

      {/* Status Update Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-7 w-full max-w-md animate-in">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
                <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">Update FDR Status</h2>
                <p className="text-sm text-gray-500">{modal.submission_id} — {modal.institution_name}</p>
              </div>
            </div>
            <div className="space-y-4">
              <select value={actionForm.status} onChange={e => setActionForm(p => ({ ...p, status: e.target.value }))}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all">
                <option value="">Select new status</option>
                {(statusOptions[modal.status] || []).map(s => (
                  <option key={s} value={s}>{s.replace('_',' ')}</option>
                ))}
              </select>
              {actionForm.status === 'rejected' && (
                <textarea value={actionForm.rejection_reason}
                  onChange={e => setActionForm(p => ({ ...p, rejection_reason: e.target.value }))}
                  className="w-full border border-red-200 rounded-xl px-4 py-2.5 bg-red-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-400 transition-all"
                  rows={3} placeholder="Rejection reason *" />
              )}
              <textarea value={actionForm.remarks}
                onChange={e => setActionForm(p => ({ ...p, remarks: e.target.value }))}
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                rows={2} placeholder="Remarks (optional)" />
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={handleStatusUpdate} disabled={loading || !actionForm.status}
                className={`flex-1 py-2.5 rounded-xl font-semibold transition-all disabled:opacity-50 shadow-sm
                  ${actionForm.status === 'rejected' ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
                {loading ? 'Updating...' : 'Confirm'}
              </button>
              <button onClick={() => setModal(null)}
                className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl font-semibold hover:bg-gray-50 transition-all">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Flag Modal */}
      {flagModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-7 w-full max-w-md">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 bg-rose-100 rounded-xl flex items-center justify-center">
                <svg className="w-5 h-5 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" /></svg>
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">Flag FDR for Discrepancy</h2>
                <p className="text-sm text-gray-500">{flagModal.submission_id} — {flagModal.institution_name}</p>
              </div>
            </div>
            <textarea value={flagReason} onChange={e => setFlagReason(e.target.value)}
              className="w-full border border-rose-200 rounded-xl px-4 py-2.5 bg-rose-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-400 transition-all"
              rows={3} placeholder="Reason for flagging (e.g. amount mismatch, missing document, incorrect bank details)..." />
            <div className="flex gap-3 mt-6">
              <button onClick={handleFlag} disabled={!flagReason}
                className="flex-1 bg-rose-600 text-white py-2.5 rounded-xl font-semibold hover:bg-rose-700 transition-all disabled:opacity-50 shadow-sm">
                Flag FDR
              </button>
              <button onClick={() => setFlagModal(null)}
                className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl font-semibold hover:bg-gray-50 transition-all">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
