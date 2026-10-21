import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMyFDRs } from '../api';
import StatusBadge from '../components/StatusBadge';

const statuses = ['submitted', 'under_review', 'approved', 'refund_initiated', 'refunded', 'rejected'];

export default function InstitutionDashboard() {
  const { user, institution } = useAuth();
  const [fdrs, setFdrs] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyFDRs().then(res => setFdrs(res.data)).finally(() => setLoading(false));
  }, []);

  const filtered = filter ? fdrs.filter(f => f.status === filter) : fdrs;

  const counts = statuses.reduce((acc, s) => {
    acc[s] = fdrs.filter(f => f.status === s).length;
    return acc;
  }, {});

  const totalAmount = fdrs.reduce((sum, f) => sum + parseFloat(f.deposit_amount || 0), 0);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">My FDR Submissions</h1>
            {institution && (
              <p className="text-gray-500 text-sm mt-1">
                {institution.institution_name} &nbsp;|&nbsp; AICTE ID: {institution.aicte_id}
              </p>
            )}
          </div>
          <Link
            to="/submit"
            className="bg-blue-900 text-white px-5 py-2 rounded-lg font-semibold hover:bg-blue-800 transition"
          >
            + Submit New FDR
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl p-4 shadow-sm border">
            <p className="text-sm text-gray-500">Total Submissions</p>
            <p className="text-3xl font-bold text-gray-800">{fdrs.length}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border">
            <p className="text-sm text-gray-500">Total Amount</p>
            <p className="text-2xl font-bold text-gray-800">₹{totalAmount.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border">
            <p className="text-sm text-gray-500">Approved</p>
            <p className="text-3xl font-bold text-green-600">{counts.approved || 0}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border">
            <p className="text-sm text-gray-500">Refunded</p>
            <p className="text-3xl font-bold text-purple-600">{counts.refunded || 0}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-4 mb-4 flex gap-2 flex-wrap">
          <button
            onClick={() => setFilter('')}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${!filter ? 'bg-blue-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            All ({fdrs.length})
          </button>
          {statuses.map(s => counts[s] > 0 && (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${filter === s ? 'bg-blue-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              {s.replace('_', ' ')} ({counts[s]})
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center text-gray-500 py-12">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center text-gray-400 py-16">
            <p className="text-lg">No FDR submissions yet.</p>
            <Link to="/submit" className="text-blue-700 text-sm mt-2 inline-block hover:underline">Submit your first FDR</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(fdr => (
              <Link to={`/fdr/${fdr.id}`} key={fdr.id}
                className="block bg-white rounded-xl border shadow-sm p-5 hover:shadow-md transition"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-800">{fdr.submission_id}</p>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {fdr.bank_name} — {fdr.branch_name || 'N/A'} &nbsp;|&nbsp; FDR No: {fdr.fdr_number}
                    </p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={fdr.status} />
                    <p className="text-sm font-semibold text-gray-700 mt-1">₹{parseFloat(fdr.deposit_amount).toLocaleString()}</p>
                  </div>
                </div>
                <div className="mt-2 flex gap-4 text-xs text-gray-400">
                  <span>Submitted: {new Date(fdr.submitted_at).toLocaleDateString()}</span>
                  {fdr.deposit_date && <span>Deposit Date: {new Date(fdr.deposit_date).toLocaleDateString()}</span>}
                  {fdr.purpose && <span>Purpose: {fdr.purpose}</span>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
