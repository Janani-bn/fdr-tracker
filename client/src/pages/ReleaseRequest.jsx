import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getFDRById, submitReleaseRequest } from '../api';

const RELEASE_CONDITIONS = [
  'All approval conditions have been fulfilled',
  'No pending compliance requirements',
  'All prescribed approvals obtained',
  'Institution has no outstanding liabilities',
  'Minimum deposit period has been completed',
];

export default function ReleaseRequest() {
  const { fdrId } = useParams();
  const navigate = useNavigate();
  const [fdr, setFdr] = useState(null);
  const [form, setForm] = useState({ request_type: 'release', reason: '' });
  const [conditions, setConditions] = useState([]);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getFDRById(fdrId).then(res => setFdr(res.data.fdr)).finally(() => setLoading(false));
  }, [fdrId]);

  const toggleCondition = (c) => {
    setConditions(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (conditions.length === 0) return setError('Please acknowledge at least one condition.');
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('fdr_id', fdrId);
      formData.append('request_type', form.request_type);
      formData.append('reason', form.reason);
      formData.append('conditions_met', JSON.stringify(conditions));
      if (file) formData.append('document', file);
      await submitReleaseRequest(formData);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-screen text-gray-500">Loading...</div>;
  if (!fdr) return <div className="text-center py-12 text-gray-500">FDR not found.</div>;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <div className="flex items-center gap-3 mb-6">
          <Link to={`/fdr/${fdrId}`} className="text-blue-700 hover:underline text-sm">&larr; Back to FDR</Link>
          <h1 className="text-2xl font-bold text-gray-800">Request Release / Refund</h1>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-5">
          <p className="text-sm font-semibold text-blue-800">FDR: {fdr.submission_id}</p>
          <p className="text-sm text-blue-600 mt-1">
            {fdr.bank_name} | FDR No: {fdr.fdr_number} | Amount: ₹{parseFloat(fdr.deposit_amount).toLocaleString()}
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-8">
          {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Request Type *</label>
              <select
                required value={form.request_type}
                onChange={e => setForm({ ...form, request_type: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="release">Release / Discharge</option>
                <option value="refund">Refund</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reason for Request *</label>
              <textarea
                required value={form.reason}
                onChange={e => setForm({ ...form, reason: e.target.value })}
                rows={4}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Explain why you are requesting release/refund of this security deposit..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">Conditions Checklist *</label>
              <p className="text-xs text-gray-500 mb-2">Confirm that the following conditions are met:</p>
              <div className="space-y-2">
                {RELEASE_CONDITIONS.map(c => (
                  <label key={c} className="flex items-start gap-3 p-3 rounded-lg border hover:bg-gray-50 cursor-pointer transition">
                    <input
                      type="checkbox"
                      checked={conditions.includes(c)}
                      onChange={() => toggleCondition(c)}
                      className="mt-0.5 rounded border-gray-300"
                    />
                    <span className="text-sm text-gray-700">{c}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Supporting Document (optional — PDF, JPG, PNG, max 5MB)
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-blue-400 transition">
                <input
                  type="file" accept=".pdf,.jpg,.jpeg,.png"
                  onChange={e => setFile(e.target.files[0])}
                  className="hidden" id="release-doc"
                />
                <label htmlFor="release-doc" className="cursor-pointer">
                  {file
                    ? <span className="text-green-600 font-medium">{file.name}</span>
                    : <span className="text-gray-500 text-sm">Click to upload supporting document</span>
                  }
                </label>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit" disabled={submitting}
                className="flex-1 bg-blue-900 text-white py-2.5 rounded-lg font-semibold hover:bg-blue-800 transition disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
              <Link to={`/fdr/${fdrId}`}
                className="flex-1 text-center border border-gray-300 text-gray-600 py-2.5 rounded-lg font-semibold hover:bg-gray-50 transition"
              >
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
