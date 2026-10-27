import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { submitFDR } from '../api';

export default function SubmitFDR() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const renewalOf = searchParams.get('renewal_of');
  const renewalId = searchParams.get('renewal_submission_id');

  const [form, setForm] = useState({
    fdr_number: '', bank_name: '', branch_name: '',
    deposit_amount: '', deposit_date: '', maturity_date: '', purpose: '',
  });
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const purposes = [
    'New Institution Approval', 'New Course Approval', 'Intake Increase',
    'Extension of Approval', 'Other',
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!file) return setError('Please upload the FDR document.');
    if (form.maturity_date && form.deposit_date && new Date(form.maturity_date) <= new Date(form.deposit_date)) {
      return setError('Maturity date must be after the deposit date.');
    }
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      if (file) formData.append('document', file);
      if (renewalOf) formData.append('renewal_of', renewalOf);
      await submitFDR(formData);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed.');
    } finally {
      setLoading(false);
    }
  };

  const field = (label, key, type = 'text', required = true) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}{required && ' *'}</label>
      <input
        type={type} required={required}
        value={form[key]}
        onChange={e => setForm({ ...form, [key]: e.target.value })}
        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6 px-4">
          <Link to="/dashboard" className="text-blue-700 hover:underline text-sm">← Back</Link>
          <h1 className="text-2xl font-bold text-gray-800">
            {renewalOf ? 'Submit Renewal FDR' : 'Submit New FDR'}
          </h1>
          {renewalOf && (
            <span className="text-xs bg-blue-100 text-blue-700 font-semibold px-3 py-1 rounded-full">
              Renewing: {renewalId}
            </span>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border p-8">
          {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              {field('FDR Number', 'fdr_number')}
              {field('Bank Name', 'bank_name')}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {field('Branch Name', 'branch_name', 'text', false)}
              {field('Deposit Amount (₹)', 'deposit_amount', 'number')}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {field('Deposit Date', 'deposit_date', 'date')}
              {field('Maturity Date', 'maturity_date', 'date', false)}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Purpose *</label>
              <select
                required value={form.purpose}
                onChange={e => setForm({ ...form, purpose: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select purpose</option>
                {purposes.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">FDR Document * (PDF, JPG, PNG — max 5MB)</label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-blue-400 transition">
                <input
                  type="file" accept=".pdf,.jpg,.jpeg,.png"
                  onChange={e => setFile(e.target.files[0])}
                  className="hidden" id="fdr-file"
                />
                <label htmlFor="fdr-file" className="cursor-pointer">
                  {file ? (
                    <span className="text-green-600 font-medium">{file.name}</span>
                  ) : (
                    <span className="text-gray-500 text-sm">Click to upload FDR document</span>
                  )}
                </label>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit" disabled={loading}
                className="flex-1 bg-blue-900 text-white py-2.5 rounded-lg font-semibold hover:bg-blue-800 transition disabled:opacity-50"
              >
                {loading ? 'Submitting...' : 'Submit FDR'}
              </button>
              <Link to="/dashboard"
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
