import { useEffect, useState } from 'react';
import { getAdminReports } from '../api';
import { useAuth } from '../context/AuthContext';
import { Navigate, Link } from 'react-router-dom';
import { exportToCSV } from '../utils/exportCsv';

export default function Reports() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('institution');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAdminReports().then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (user?.role !== 'aicte_admin') return <Navigate to="/dashboard" replace />;

  if (loading) return <div className="flex justify-center items-center h-96 text-gray-400">Loading reports...</div>;

  const { institutionWise, upcomingMaturity, renewalHistory, missingDocuments } = data || {};

  const exportHandlers = {
    institution: () => exportToCSV(institutionWise || [], [
      { label: 'Institution', key: 'institution_name' },
      { label: 'AICTE ID', key: 'aicte_id' },
      { label: 'Region', key: r => r.region || 'N/A' },
      { label: 'Total', key: 'total' },
      { label: 'Approved', key: 'approved' },
      { label: 'Pending', key: 'pending' },
      { label: 'Refunded', key: 'refunded' },
      { label: 'Active Amount', key: r => parseFloat(r.active_amount || 0) },
      { label: 'Expiring', key: 'expiring' },
      { label: 'Matured', key: 'matured' },
      { label: 'Flagged', key: 'flagged' },
    ], 'institution_wise_report'),
    maturity: () => exportToCSV(upcomingMaturity || [], [
      { label: 'Institution', key: 'institution_name' },
      { label: 'AICTE ID', key: 'aicte_id' },
      { label: 'Submission ID', key: 'submission_id' },
      { label: 'FDR Number', key: 'fdr_number' },
      { label: 'Bank', key: 'bank_name' },
      { label: 'Amount', key: r => parseFloat(r.deposit_amount) },
      { label: 'Maturity Date', key: r => new Date(r.maturity_date).toLocaleDateString() },
      { label: 'Days Left', key: 'days_left' },
    ], 'upcoming_maturity_report'),
    renewal: () => exportToCSV(renewalHistory || [], [
      { label: 'Institution', key: 'institution_name' },
      { label: 'AICTE ID', key: 'aicte_id' },
      { label: 'Renewal Submission ID', key: 'submission_id' },
      { label: 'Renewed From', key: r => r.renewed_from || '—' },
      { label: 'Status', key: 'status' },
      { label: 'Amount', key: r => parseFloat(r.deposit_amount) },
      { label: 'Submitted On', key: r => new Date(r.submitted_at).toLocaleDateString() },
    ], 'renewal_history_report'),
    missing: () => exportToCSV(missingDocuments || [], [
      { label: 'Institution', key: 'institution_name' },
      { label: 'AICTE ID', key: 'aicte_id' },
      { label: 'Submission ID', key: 'submission_id' },
      { label: 'FDR Number', key: 'fdr_number' },
      { label: 'Amount', key: r => parseFloat(r.deposit_amount) },
      { label: 'Status', key: 'status' },
      { label: 'Missing FDR Document', key: r => r.missing_fdr_doc ? 'Yes' : 'No' },
      { label: 'Missing Bank Verification', key: r => r.missing_bank_verification ? 'Yes' : 'No' },
    ], 'missing_documents_report'),
  };

  const tabs = [
    { key: 'institution', label: 'Institution-wise' },
    { key: 'maturity', label: 'Upcoming Maturity' },
    { key: 'renewal', label: 'Renewal History' },
    { key: 'missing', label: 'Missing Documents' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-2xl font-bold text-gray-800">Reports</h1>
          <button onClick={exportHandlers[tab]}
            className="text-sm bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition font-medium">
            Export CSV
          </button>
        </div>
        <p className="text-gray-500 text-sm mb-6">FDR Management Analytics & Monitoring</p>

        <div className="flex gap-2 mb-6 border-b">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`pb-2 px-3 text-sm font-medium border-b-2 -mb-px transition
                ${tab === t.key ? 'border-blue-900 text-blue-900' : 'border-transparent text-gray-400 hover:text-gray-600'}`}>
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'institution' && (
          <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {['Institution','AICTE ID','Region','Total','Approved','Pending','Refunded','Active Amount','Expiring','Matured','Flagged'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {institutionWise?.map((r, i) => (
                  <tr key={i} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-800">{r.institution_name}</td>
                    <td className="px-4 py-3 text-gray-500">{r.aicte_id}</td>
                    <td className="px-4 py-3">{r.region || 'N/A'}</td>
                    <td className="px-4 py-3 font-semibold">{r.total}</td>
                    <td className="px-4 py-3 text-green-600">{r.approved}</td>
                    <td className="px-4 py-3 text-blue-600">{r.pending}</td>
                    <td className="px-4 py-3 text-purple-600">{r.refunded}</td>
                    <td className="px-4 py-3 font-medium">₹{parseFloat(r.active_amount || 0).toLocaleString()}</td>
                    <td className="px-4 py-3 text-orange-600 font-medium">{r.expiring}</td>
                    <td className="px-4 py-3 text-red-600 font-medium">{r.matured}</td>
                    <td className="px-4 py-3 text-red-700 font-bold">{r.flagged}</td>
                  </tr>
                ))}
                {!institutionWise?.length && (
                  <tr><td colSpan={11} className="text-center py-8 text-gray-400">No data</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'maturity' && (
          <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
            <div className="p-4 border-b bg-orange-50">
              <p className="text-sm font-semibold text-orange-700">FDRs maturing within the next 90 days — renewal or action required</p>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {['Institution','AICTE ID','Submission ID','FDR Number','Bank','Amount','Maturity Date','Days Left'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {upcomingMaturity?.map((r, i) => (
                  <tr key={i} className={`border-t hover:bg-gray-50 ${r.days_left <= 15 ? 'bg-orange-50' : ''}`}>
                    <td className="px-4 py-3 font-medium text-gray-800">{r.institution_name}</td>
                    <td className="px-4 py-3 text-gray-500">{r.aicte_id}</td>
                    <td className="px-4 py-3 text-blue-600">{r.submission_id}</td>
                    <td className="px-4 py-3">{r.fdr_number}</td>
                    <td className="px-4 py-3">{r.bank_name}</td>
                    <td className="px-4 py-3 font-medium">₹{parseFloat(r.deposit_amount).toLocaleString()}</td>
                    <td className="px-4 py-3">{new Date(r.maturity_date).toLocaleDateString()}</td>
                    <td className={`px-4 py-3 font-semibold ${r.days_left <= 15 ? 'text-red-600' : 'text-orange-600'}`}>
                      {r.days_left} days
                    </td>
                  </tr>
                ))}
                {!upcomingMaturity?.length && (
                  <tr><td colSpan={8} className="text-center py-8 text-gray-400">No FDRs maturing in the next 90 days</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'renewal' && (
          <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {['Institution','AICTE ID','Renewal Submission ID','Renewed From','Status','Amount','Submitted On'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {renewalHistory?.map((r, i) => (
                  <tr key={i} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-800">{r.institution_name}</td>
                    <td className="px-4 py-3 text-gray-500">{r.aicte_id}</td>
                    <td className="px-4 py-3 text-blue-600">{r.submission_id}</td>
                    <td className="px-4 py-3 text-gray-500">{r.renewed_from || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold
                        ${r.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {r.status.replace('_',' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium">₹{parseFloat(r.deposit_amount).toLocaleString()}</td>
                    <td className="px-4 py-3 text-gray-400">{new Date(r.submitted_at).toLocaleDateString()}</td>
                  </tr>
                ))}
                {!renewalHistory?.length && (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-400">No renewal submissions yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'missing' && (
          <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
            <div className="p-4 border-b bg-red-50">
              <p className="text-sm font-semibold text-red-700">
                FDRs with missing documents or pending bank verification — {missingDocuments?.length || 0} records require attention
              </p>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {['Institution', 'AICTE ID', 'Submission ID', 'FDR Number', 'Amount', 'Status', 'Missing Items'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {missingDocuments?.map((r, i) => (
                  <tr key={i} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-800">{r.institution_name}</td>
                    <td className="px-4 py-3 text-gray-500">{r.aicte_id}</td>
                    <td className="px-4 py-3">
                      <Link to={`/fdr/${r.id}`} className="text-blue-600 hover:underline">{r.submission_id}</Link>
                    </td>
                    <td className="px-4 py-3">{r.fdr_number}</td>
                    <td className="px-4 py-3 font-medium">₹{parseFloat(r.deposit_amount).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold
                        ${r.status === 'approved' ? 'bg-green-100 text-green-700' :
                          r.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {r.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        {r.missing_fdr_doc && (
                          <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium inline-block w-fit">
                            No FDR document
                          </span>
                        )}
                        {r.missing_bank_verification && (
                          <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-medium inline-block w-fit">
                            No bank verification
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!missingDocuments?.length && (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-400">All FDRs have complete documentation</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
