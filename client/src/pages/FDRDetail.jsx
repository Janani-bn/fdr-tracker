import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getFDRById } from '../api';
import StatusBadge from '../components/StatusBadge';

const statusSteps = ['submitted', 'under_review', 'approved', 'refund_initiated', 'refunded'];

export default function FDRDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getFDRById(id).then(res => setData(res.data)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="flex justify-center items-center h-screen text-gray-500">Loading...</div>;
  if (!data) return <div className="text-center py-12 text-gray-500">FDR not found.</div>;

  const { fdr, history } = data;
  const currentStepIdx = fdr.status === 'rejected' ? -1 : statusSteps.indexOf(fdr.status);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap">
          <Link to={user.role === 'aicte_admin' ? '/admin' : '/dashboard'} className="text-blue-700 hover:underline text-sm">← Back</Link>
          <h1 className="text-xl font-bold text-gray-800">{fdr.submission_id}</h1>
          <StatusBadge status={fdr.status} />
          {fdr.validity_status && !['pending_verification','rejected','refund_initiated','released'].includes(fdr.validity_status) && (
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full
              ${fdr.validity_status === 'expiring' ? 'bg-orange-100 text-orange-700' :
                fdr.validity_status === 'matured' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
              {fdr.validity_status}
            </span>
          )}
          {fdr.renewal_of && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">Renewal of {fdr.renewed_from_id}</span>}
          {fdr.renewed_by_id && <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">Renewed as: {fdr.renewed_by_id}</span>}
          </div>
          {user.role === 'institution' && (fdr.validity_status === 'expiring' || fdr.validity_status === 'matured') && !fdr.renewed_by_id && (
            <Link to={`/submit?renewal_of=${fdr.id}&renewal_submission_id=${fdr.submission_id}`}
              className="text-sm bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition font-semibold">
              Submit Renewal FDR
            </Link>
          )}
        </div>

        {fdr.status !== 'rejected' && (
          <div className="bg-white rounded-xl border shadow-sm p-6 mb-5">
            <p className="text-sm font-semibold text-gray-600 mb-4">Progress</p>
            <div className="flex items-center">
              {statusSteps.map((step, i) => (
                <div key={step} className="flex items-center flex-1">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold
                    ${i <= currentStepIdx ? 'bg-blue-900 text-white' : 'bg-gray-200 text-gray-500'}`}>
                    {i < currentStepIdx ? '✓' : i + 1}
                  </div>
                  <p className={`text-xs mt-1 absolute translate-y-6 -translate-x-2 whitespace-nowrap
                    ${i <= currentStepIdx ? 'text-blue-900 font-medium' : 'text-gray-400'}`}>
                    {step.replace('_', ' ')}
                  </p>
                  {i < statusSteps.length - 1 && (
                    <div className={`flex-1 h-1 mx-1 ${i < currentStepIdx ? 'bg-blue-900' : 'bg-gray-200'}`} />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {fdr.status === 'rejected' && fdr.rejection_reason && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-5">
            <p className="text-red-700 font-semibold text-sm">Rejection Reason</p>
            <p className="text-red-600 text-sm mt-1">{fdr.rejection_reason}</p>
          </div>
        )}

        <div className="bg-white rounded-xl border shadow-sm p-6 mb-5">
          <p className="text-sm font-semibold text-gray-600 mb-4">FDR Details</p>
          <div className="grid grid-cols-2 gap-4 text-sm">
            {[
              ['Institution', fdr.institution_name],
              ['AICTE ID', fdr.aicte_id],
              ['FDR Number', fdr.fdr_number],
              ['Bank Name', fdr.bank_name],
              ['Branch', fdr.branch_name || 'N/A'],
              ['Deposit Amount', `₹${parseFloat(fdr.deposit_amount).toLocaleString()}`],
              ['Deposit Date', new Date(fdr.deposit_date).toLocaleDateString()],
              ['Maturity Date', fdr.maturity_date ? new Date(fdr.maturity_date).toLocaleDateString() : 'N/A'],
              ['Purpose', fdr.purpose || 'N/A'],
              ['Submitted On', new Date(fdr.submitted_at).toLocaleString()],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-gray-400">{label}</p>
                <p className="font-medium text-gray-800">{value}</p>
              </div>
            ))}
          </div>

          {fdr.document_url && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm text-gray-400 mb-1">Uploaded Document</p>
              <a
                href={fdr.document_url} target="_blank" rel="noreferrer"
                className="inline-flex items-center gap-2 text-blue-700 text-sm hover:underline"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                {fdr.document_name || 'View Document'}
              </a>
            </div>
          )}

          {fdr.admin_remarks && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm text-gray-400">Admin Remarks</p>
              <p className="text-sm text-gray-700 mt-1">{fdr.admin_remarks}</p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border shadow-sm p-6">
          <p className="text-sm font-semibold text-gray-600 mb-4">Activity Timeline</p>
          <div className="space-y-4">
            {history.map((h, i) => (
              <div key={h.id} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="w-3 h-3 rounded-full bg-blue-900 mt-1" />
                  {i < history.length - 1 && <div className="w-0.5 flex-1 bg-gray-200 mt-1" />}
                </div>
                <div className="pb-4">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={h.status} />
                    <span className="text-xs text-gray-400">{new Date(h.changed_at).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">By: {h.officer_name}</p>
                  {h.remarks && <p className="text-sm text-gray-500 mt-0.5 italic">"{h.remarks}"</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
