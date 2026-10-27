import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getFDRById, submitBankVerification, verifyViaBankAPI, getObservations, addObservation, deleteObservation, getFDRRisk, downloadDocument } from '../api';
import StatusBadge from '../components/StatusBadge';

const ADMIN_ROLES = ['aicte_admin', 'verifier', 'approver', 'super_admin'];

const verificationStatusColor = {
  verified: 'bg-green-100 text-green-700',
  mismatch: 'bg-red-100 text-red-700',
  failed: 'bg-red-100 text-red-700',
  pending: 'bg-yellow-100 text-yellow-700',
};

const statusSteps = ['submitted', 'under_review', 'approved', 'refund_initiated', 'refunded'];

export default function FDRDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showVerifyForm, setShowVerifyForm] = useState(false);
  const [verifyForm, setVerifyForm] = useState({
    verification_status: '', verified_amount: '', verified_bank_name: '',
    verified_branch: '', verified_maturity_date: '', verified_deposit_date: '',
    verified_fdr_number: '', verification_reference: '', verification_method: 'manual',
    discrepancies: '',
  });
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [bankApiLoading, setBankApiLoading] = useState(false);

  const loadData = () => getFDRById(id).then(res => setData(res.data));

  useEffect(() => {
    loadData().finally(() => setLoading(false));
  }, [id]);

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    if (!verifyForm.verification_status) return;
    setVerifyLoading(true);
    setVerifyError('');
    try {
      await submitBankVerification(id, verifyForm);
      setShowVerifyForm(false);
      setVerifyForm({
        verification_status: '', verified_amount: '', verified_bank_name: '',
        verified_branch: '', verified_maturity_date: '', verified_deposit_date: '',
        verified_fdr_number: '', verification_reference: '', verification_method: 'manual',
        discrepancies: '',
      });
      loadData();
    } catch (err) {
      setVerifyError(err.response?.data?.message || 'Verification failed.');
    } finally {
      setVerifyLoading(false);
    }
  };

  const prefillFromFDR = () => {
    if (!data?.fdr) return;
    const f = data.fdr;
    setVerifyForm(prev => ({
      ...prev,
      verified_amount: f.deposit_amount || '',
      verified_bank_name: f.bank_name || '',
      verified_branch: f.branch_name || '',
      verified_maturity_date: f.maturity_date ? f.maturity_date.split('T')[0] : '',
      verified_deposit_date: f.deposit_date ? f.deposit_date.split('T')[0] : '',
      verified_fdr_number: f.fdr_number || '',
    }));
  };

  const handleBankApiVerify = async () => {
    setBankApiLoading(true);
    try {
      await verifyViaBankAPI(id);
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Bank API verification failed.');
    } finally {
      setBankApiLoading(false);
    }
  };

  const [observations, setObservations] = useState([]);
  const [obsText, setObsText] = useState('');
  const [obsCategory, setObsCategory] = useState('general');
  const [obsLoading, setObsLoading] = useState(false);

  const [riskData, setRiskData] = useState(null);
  const [riskExpanded, setRiskExpanded] = useState(false);

  const loadObservations = () => {
    if (ADMIN_ROLES.includes(user.role)) {
      getObservations(id).then(r => setObservations(r.data)).catch(() => {});
    }
  };

  const loadRisk = () => {
    if (ADMIN_ROLES.includes(user.role)) {
      getFDRRisk(id).then(r => setRiskData(r.data)).catch(() => {});
    }
  };

  const handleDocumentDownload = async (e) => {
    e.preventDefault();
    try {
      const res = await downloadDocument(id);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = fdr?.document_name || 'fdr-document';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert('Document download failed. Please try again.');
    }
  };

  useEffect(() => { if (!loading && data) { loadObservations(); loadRisk(); } }, [loading, data]);

  const handleAddObservation = async (e) => {
    e.preventDefault();
    if (!obsText.trim()) return;
    setObsLoading(true);
    try {
      await addObservation(id, { observation: obsText, category: obsCategory });
      setObsText('');
      setObsCategory('general');
      loadObservations();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add observation.');
    } finally {
      setObsLoading(false);
    }
  };

  const handleDeleteObs = async (obsId) => {
    try {
      await deleteObservation(obsId);
      loadObservations();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete.');
    }
  };

  if (loading) return <div className="flex justify-center items-center h-screen text-gray-500">Loading...</div>;
  if (!data) return <div className="text-center py-12 text-gray-500">FDR not found.</div>;

  const { fdr, history, verifications = [], releaseRequests = [] } = data;
  const isAdmin = ADMIN_ROLES.includes(user.role);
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

        {isAdmin && riskData && (
          <div className={`rounded-xl border shadow-sm p-5 mb-5 border-l-4
            ${riskData.level === 'high' ? 'bg-red-50 border-l-red-500' :
              riskData.level === 'medium' ? 'bg-amber-50 border-l-amber-400' :
              'bg-emerald-50 border-l-emerald-400'}`}>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center
                  ${riskData.level === 'high' ? 'bg-red-100' : riskData.level === 'medium' ? 'bg-amber-100' : 'bg-emerald-100'}`}>
                  <svg className={`w-5 h-5 ${riskData.level === 'high' ? 'text-red-600' : riskData.level === 'medium' ? 'text-amber-600' : 'text-emerald-600'}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-gray-800">Risk Assessment</p>
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full
                      ${riskData.level === 'high' ? 'bg-red-100 text-red-700' :
                        riskData.level === 'medium' ? 'bg-amber-100 text-amber-700' :
                        'bg-emerald-100 text-emerald-700'}`}>
                      {riskData.level === 'high' ? 'High Risk' : riskData.level === 'medium' ? 'Medium Risk' : 'Low Risk'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Score: <span className="font-bold text-gray-700">{riskData.score}</span>
                    {riskData.factors.length > 0 && (
                      <span className="ml-2">— {riskData.factors[0].label}{riskData.factors.length > 1 ? ` +${riskData.factors.length - 1} more` : ''}</span>
                    )}
                  </p>
                </div>
              </div>
              <button onClick={() => setRiskExpanded(p => !p)}
                className="text-xs font-semibold text-indigo-600 border border-indigo-200 px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition-colors bg-white">
                {riskExpanded ? 'Hide Details' : 'Explain Score'}
              </button>
            </div>

            {riskExpanded && (
              <div className="mt-4 pt-4 border-t border-gray-200 space-y-2">
                {riskData.factors.length === 0 ? (
                  <p className="text-sm text-gray-500">No risk signals detected.</p>
                ) : riskData.factors.map(f => (
                  <div key={f.key} className="flex items-start gap-3 bg-white rounded-lg p-3 border border-gray-100 shadow-sm">
                    <svg className={`w-4 h-4 mt-0.5 shrink-0 ${riskData.level === 'high' ? 'text-red-500' : riskData.level === 'medium' ? 'text-amber-500' : 'text-emerald-500'}`}
                      fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-gray-800">{f.label}</p>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full shrink-0
                          ${riskData.level === 'high' ? 'bg-red-100 text-red-700' :
                            riskData.level === 'medium' ? 'bg-amber-100 text-amber-700' :
                            'bg-emerald-100 text-emerald-700'}`}>+{f.points} pts</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{f.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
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
              <button
                onClick={handleDocumentDownload}
                className="inline-flex items-center gap-2 text-blue-700 text-sm hover:underline"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                {fdr.document_name || 'Download Document'}
              </button>
            </div>
          )}

          {fdr.admin_remarks && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm text-gray-400">Admin Remarks</p>
              <p className="text-sm text-gray-700 mt-1">{fdr.admin_remarks}</p>
            </div>
          )}
        </div>

        {/* Bank Verification Section */}
        <div className="bg-white rounded-xl border shadow-sm p-6 mb-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-gray-600">Bank Verification</p>
            {isAdmin && !showVerifyForm && (
              <div className="flex items-center gap-2">
                <button onClick={handleBankApiVerify} disabled={bankApiLoading}
                  className="text-xs bg-green-600 text-white px-4 py-1.5 rounded-lg hover:bg-green-700 transition font-medium disabled:opacity-50">
                  {bankApiLoading ? 'Verifying...' : 'Verify via Bank API'}
                </button>
                <button onClick={() => { setShowVerifyForm(true); setVerifyError(''); }}
                  className="text-xs bg-blue-900 text-white px-4 py-1.5 rounded-lg hover:bg-blue-800 transition font-medium">
                  + Manual Verification
                </button>
              </div>
            )}
          </div>

          {showVerifyForm && (
            <form onSubmit={handleVerifySubmit} className="bg-gray-50 border rounded-xl p-5 mb-5">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm font-semibold text-gray-700">New Bank Verification</p>
                <button type="button" onClick={prefillFromFDR}
                  className="text-xs text-blue-700 border border-blue-200 px-3 py-1 rounded-lg hover:bg-blue-50 transition">
                  Pre-fill from FDR
                </button>
              </div>
              {verifyError && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4">{verifyError}</div>}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Verification Status *</label>
                  <select required value={verifyForm.verification_status}
                    onChange={e => setVerifyForm(p => ({ ...p, verification_status: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select status</option>
                    <option value="verified">Verified — All details match</option>
                    <option value="mismatch">Mismatch — Discrepancies found</option>
                    <option value="failed">Failed — Could not verify</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Verified FDR Number</label>
                  <input value={verifyForm.verified_fdr_number}
                    onChange={e => setVerifyForm(p => ({ ...p, verified_fdr_number: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={fdr.fdr_number} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Verified Amount (₹)</label>
                  <input type="number" value={verifyForm.verified_amount}
                    onChange={e => setVerifyForm(p => ({ ...p, verified_amount: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={fdr.deposit_amount} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Verified Bank Name</label>
                  <input value={verifyForm.verified_bank_name}
                    onChange={e => setVerifyForm(p => ({ ...p, verified_bank_name: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={fdr.bank_name} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Verified Branch</label>
                  <input value={verifyForm.verified_branch}
                    onChange={e => setVerifyForm(p => ({ ...p, verified_branch: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={fdr.branch_name || ''} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Verified Deposit Date</label>
                  <input type="date" value={verifyForm.verified_deposit_date}
                    onChange={e => setVerifyForm(p => ({ ...p, verified_deposit_date: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Verified Maturity Date</label>
                  <input type="date" value={verifyForm.verified_maturity_date}
                    onChange={e => setVerifyForm(p => ({ ...p, verified_maturity_date: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Verification Method</label>
                  <select value={verifyForm.verification_method}
                    onChange={e => setVerifyForm(p => ({ ...p, verification_method: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="manual">Manual verification</option>
                    <option value="bank_portal">Bank portal</option>
                    <option value="bank_letter">Bank confirmation letter</option>
                    <option value="phone">Phone verification</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Reference Number</label>
                  <input value={verifyForm.verification_reference}
                    onChange={e => setVerifyForm(p => ({ ...p, verification_reference: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Bank ref / confirmation ID" />
                </div>
                {(verifyForm.verification_status === 'mismatch' || verifyForm.verification_status === 'failed') && (
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Discrepancies / Notes *</label>
                    <textarea value={verifyForm.discrepancies}
                      onChange={e => setVerifyForm(p => ({ ...p, discrepancies: e.target.value }))}
                      rows={3} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-400"
                      placeholder="Describe the discrepancies found..." />
                  </div>
                )}
              </div>
              <div className="flex gap-3 mt-4">
                <button type="submit" disabled={verifyLoading || !verifyForm.verification_status}
                  className="bg-blue-900 text-white px-5 py-2 rounded-lg font-semibold hover:bg-blue-800 transition disabled:opacity-50 text-sm">
                  {verifyLoading ? 'Submitting...' : 'Submit Verification'}
                </button>
                <button type="button" onClick={() => setShowVerifyForm(false)}
                  className="border border-gray-300 text-gray-600 px-5 py-2 rounded-lg font-semibold hover:bg-gray-50 transition text-sm">
                  Cancel
                </button>
              </div>
            </form>
          )}

          {verifications.length === 0 ? (
            <p className="text-sm text-gray-400">No bank verifications recorded yet.</p>
          ) : (
            <div className="space-y-4">
              {verifications.map(v => {
                const fields = [
                  { label: 'FDR Number', submitted: fdr.fdr_number, verified: v.verified_fdr_number },
                  { label: 'Amount', submitted: `₹${parseFloat(fdr.deposit_amount).toLocaleString()}`, verified: v.verified_amount ? `₹${parseFloat(v.verified_amount).toLocaleString()}` : null, rawSubmitted: parseFloat(fdr.deposit_amount), rawVerified: v.verified_amount ? parseFloat(v.verified_amount) : null },
                  { label: 'Bank', submitted: fdr.bank_name, verified: v.verified_bank_name },
                  { label: 'Branch', submitted: fdr.branch_name, verified: v.verified_branch },
                  { label: 'Deposit Date', submitted: fdr.deposit_date?.split('T')[0], verified: v.verified_deposit_date?.split('T')[0] },
                  { label: 'Maturity Date', submitted: fdr.maturity_date?.split('T')[0], verified: v.verified_maturity_date?.split('T')[0] },
                ];
                return (
                  <div key={v.id} className={`border rounded-xl p-4 ${v.verification_status === 'verified' ? 'border-green-200 bg-green-50' : v.verification_status === 'mismatch' ? 'border-red-200 bg-red-50' : 'border-yellow-200 bg-yellow-50'}`}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${verificationStatusColor[v.verification_status] || 'bg-gray-100 text-gray-600'}`}>
                          {v.verification_status}
                        </span>
                        <span className="text-xs text-gray-500">by {v.verified_by_name}</span>
                        <span className="text-xs text-gray-400">{new Date(v.verified_at || v.created_at).toLocaleString()}</span>
                      </div>
                      {v.verification_method && (
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                          {v.verification_method.replace('_', ' ')}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="font-semibold text-gray-500 pb-1">Field</div>
                      <div className="font-semibold text-gray-500 pb-1">Institution Submitted</div>
                      <div className="font-semibold text-gray-500 pb-1">Bank Verified</div>
                      {fields.map(f => {
                        if (!f.verified) return null;
                        const match = f.rawSubmitted !== undefined
                          ? f.rawSubmitted === f.rawVerified
                          : f.submitted?.toLowerCase() === f.verified?.toLowerCase();
                        return [
                          <div key={f.label + '-l'} className="text-gray-600 py-1 border-t border-gray-200">{f.label}</div>,
                          <div key={f.label + '-s'} className="text-gray-700 py-1 border-t border-gray-200">{f.submitted || '—'}</div>,
                          <div key={f.label + '-v'} className={`py-1 border-t border-gray-200 font-medium ${match ? 'text-green-700' : 'text-red-600'}`}>
                            {f.verified} {match ? '✓' : '✗'}
                          </div>,
                        ];
                      })}
                    </div>

                    {v.discrepancies && (
                      <div className="mt-3 pt-3 border-t border-red-200">
                        <p className="text-xs font-semibold text-red-700">Discrepancies:</p>
                        <p className="text-xs text-red-600 mt-1">{v.discrepancies}</p>
                      </div>
                    )}
                    {v.verification_reference && (
                      <p className="text-xs text-gray-500 mt-2">Ref: {v.verification_reference}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Release Requests Section */}
        {releaseRequests.length > 0 && (
          <div className="bg-white rounded-xl border shadow-sm p-6 mb-5">
            <p className="text-sm font-semibold text-gray-600 mb-4">Release / Refund Requests</p>
            <div className="space-y-3">
              {releaseRequests.map(rr => (
                <div key={rr.id} className={`border rounded-xl p-4 ${rr.status === 'approved' ? 'border-green-200 bg-green-50' : rr.status === 'rejected' ? 'border-red-200 bg-red-50' : 'border-yellow-200 bg-yellow-50'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full
                      ${rr.status === 'approved' ? 'bg-green-100 text-green-700' : rr.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                      {rr.status.replace('_', ' ')}
                    </span>
                    <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">{rr.request_type}</span>
                    <span className="text-xs text-gray-400">{new Date(rr.created_at).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-gray-700">{rr.reason}</p>
                  {rr.admin_remarks && (
                    <p className="text-sm text-gray-500 mt-1 italic">Admin: "{rr.admin_remarks}"</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Release Request Button for Institution */}
        {user.role === 'institution' && fdr.status === 'approved' && releaseRequests.every(rr => rr.status === 'rejected') && (
          <div className="mb-5">
            <Link to={`/release-request/${fdr.id}`}
              className="inline-block text-sm bg-purple-600 text-white px-5 py-2.5 rounded-lg hover:bg-purple-700 transition font-semibold">
              Request Release / Refund
            </Link>
          </div>
        )}

        {/* Scrutiny Observations — admin only */}
        {isAdmin && (
          <div className="bg-white rounded-xl border shadow-sm p-6 mb-5">
            <p className="text-sm font-semibold text-gray-600 mb-4">Scrutiny Observations</p>

            <form onSubmit={handleAddObservation} className="flex gap-3 mb-4">
              <select value={obsCategory} onChange={e => setObsCategory(e.target.value)}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="general">General</option>
                <option value="document_issue">Document Issue</option>
                <option value="amount_discrepancy">Amount Discrepancy</option>
                <option value="compliance">Compliance</option>
                <option value="follow_up">Follow-up Required</option>
              </select>
              <input value={obsText} onChange={e => setObsText(e.target.value)}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Add an observation or note..." />
              <button type="submit" disabled={obsLoading || !obsText.trim()}
                className="bg-blue-900 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-800 transition disabled:opacity-50">
                {obsLoading ? '...' : 'Add'}
              </button>
            </form>

            {observations.length === 0 ? (
              <p className="text-sm text-gray-400">No observations recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {observations.map(o => {
                  const catColors = {
                    general: 'bg-gray-100 text-gray-600',
                    document_issue: 'bg-red-100 text-red-700',
                    amount_discrepancy: 'bg-orange-100 text-orange-700',
                    compliance: 'bg-purple-100 text-purple-700',
                    follow_up: 'bg-blue-100 text-blue-700',
                  };
                  return (
                    <div key={o.id} className="flex items-start justify-between gap-3 p-3 rounded-lg border bg-gray-50">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${catColors[o.category] || catColors.general}`}>
                            {(o.category || 'general').replace('_', ' ')}
                          </span>
                          <span className="text-xs text-gray-500">{o.author_name}</span>
                          <span className="text-xs text-gray-400">{new Date(o.created_at).toLocaleString()}</span>
                        </div>
                        <p className="text-sm text-gray-700">{o.observation}</p>
                      </div>
                      {o.user_id === user.id && (
                        <button onClick={() => handleDeleteObs(o.id)}
                          className="text-xs text-red-500 hover:text-red-700 transition mt-1">
                          Delete
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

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
