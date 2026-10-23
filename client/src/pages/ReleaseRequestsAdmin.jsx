import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAllReleaseRequests, reviewReleaseRequest } from '../api';

const statusColor = {
  pending: 'bg-yellow-100 text-yellow-700',
  under_review: 'bg-blue-100 text-blue-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
};

export default function ReleaseRequestsAdmin() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [actionForm, setActionForm] = useState({ status: '', admin_remarks: '' });
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    getAllReleaseRequests().then(r => setRequests(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleReview = async () => {
    if (!actionForm.status) return;
    setSubmitting(true);
    try {
      await reviewReleaseRequest(modal.id, actionForm);
      setModal(null);
      setActionForm({ status: '', admin_remarks: '' });
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-96 text-gray-400">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex items-center gap-3 mb-6">
          <Link to="/admin" className="text-blue-700 hover:underline text-sm">&larr; Back</Link>
          <h1 className="text-2xl font-bold text-gray-800">Release / Refund Requests</h1>
        </div>

        {requests.length === 0 ? (
          <div className="text-center text-gray-400 py-16">No release/refund requests yet.</div>
        ) : (
          <div className="space-y-3">
            {requests.map(rr => (
              <div key={rr.id} className={`bg-white rounded-xl border shadow-sm p-5
                ${rr.status === 'pending' ? 'border-l-4 border-l-yellow-400' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-gray-800">{rr.institution_name}</p>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusColor[rr.status]}`}>
                        {rr.status.replace('_', ' ')}
                      </span>
                      <span className="text-xs bg-purple-100 text-purple-700 font-semibold px-2 py-0.5 rounded-full">
                        {rr.request_type}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      AICTE: {rr.aicte_id} | FDR: {rr.submission_id} | ₹{parseFloat(rr.deposit_amount).toLocaleString()}
                    </p>
                    <p className="text-sm text-gray-600 mt-2"><span className="font-medium">Reason:</span> {rr.reason}</p>
                    {rr.conditions_met && JSON.parse(rr.conditions_met).length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs text-gray-400 font-medium">Conditions acknowledged:</p>
                        <ul className="text-xs text-gray-500 mt-1 space-y-0.5">
                          {JSON.parse(rr.conditions_met).map((c, i) => (
                            <li key={i} className="flex items-center gap-1">
                              <span className="text-green-500">&#10003;</span> {c}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {rr.admin_remarks && (
                      <p className="text-sm text-gray-500 mt-2 italic">Admin: "{rr.admin_remarks}"</p>
                    )}
                    <p className="text-xs text-gray-400 mt-2">
                      Submitted: {new Date(rr.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Link to={`/fdr/${rr.fdr_id}`}
                      className="text-xs text-blue-700 border border-blue-200 px-3 py-1 rounded-lg hover:bg-blue-50 transition">
                      View FDR
                    </Link>
                    {(rr.status === 'pending' || rr.status === 'under_review') && (
                      <button
                        onClick={() => { setModal(rr); setActionForm({ status: '', admin_remarks: '' }); }}
                        className="text-xs bg-blue-900 text-white px-3 py-1 rounded-lg hover:bg-blue-800 transition">
                        Review
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
            <h2 className="text-lg font-bold text-gray-800 mb-1">Review Release Request</h2>
            <p className="text-sm text-gray-500 mb-4">
              {modal.submission_id} — {modal.institution_name} — {modal.request_type}
            </p>
            <div className="space-y-4">
              <select value={actionForm.status} onChange={e => setActionForm(p => ({ ...p, status: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Select action</option>
                {modal.status === 'pending' && <option value="under_review">Mark Under Review</option>}
                <option value="approved">Approve</option>
                <option value="rejected">Reject</option>
              </select>
              <textarea value={actionForm.admin_remarks}
                onChange={e => setActionForm(p => ({ ...p, admin_remarks: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3} placeholder="Remarks (optional)" />
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={handleReview} disabled={submitting || !actionForm.status}
                className="flex-1 bg-blue-900 text-white py-2 rounded-lg font-semibold hover:bg-blue-800 transition disabled:opacity-50">
                {submitting ? 'Processing...' : 'Confirm'}
              </button>
              <button onClick={() => setModal(null)}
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
