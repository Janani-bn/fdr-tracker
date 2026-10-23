import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAlertConfigs, createAlertConfig, updateAlertConfig, deleteAlertConfig, triggerMaturityScan } from '../api';

const alertTypeLabels = {
  maturity_warning: { label: 'Maturity Warning', color: 'bg-orange-100 text-orange-700', desc: 'Notify before FDR maturity date' },
  maturity_critical: { label: 'Maturity Critical', color: 'bg-red-100 text-red-700', desc: 'Urgent alert close to maturity' },
  verification_pending: { label: 'Verification Pending', color: 'bg-blue-100 text-blue-700', desc: 'Remind about unverified FDRs' },
  verification_overdue: { label: 'Verification Overdue', color: 'bg-purple-100 text-purple-700', desc: 'Escalate long-pending verifications' },
};

const alertTypes = Object.keys(alertTypeLabels);

export default function AlertSettings() {
  const [configs, setConfigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ alert_type: '', days_before: '', is_active: true });
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [scanMsg, setScanMsg] = useState('');

  const load = () => {
    getAlertConfigs().then(r => setConfigs(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const resetForm = () => {
    setForm({ alert_type: '', days_before: '', is_active: true });
    setEditId(null);
    setShowForm(false);
    setError('');
  };

  const startEdit = (c) => {
    setForm({ alert_type: c.alert_type, days_before: c.days_before, is_active: c.is_active });
    setEditId(c.id);
    setShowForm(true);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.alert_type || !form.days_before) return setError('All fields are required.');
    setSaving(true);
    setError('');
    try {
      if (editId) {
        await updateAlertConfig(editId, form);
      } else {
        await createAlertConfig(form);
      }
      resetForm();
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this alert configuration?')) return;
    try {
      await deleteAlertConfig(id);
      load();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete.');
    }
  };

  const handleToggle = async (c) => {
    await updateAlertConfig(c.id, { ...c, is_active: !c.is_active });
    load();
  };

  const handleScan = async () => {
    setScanMsg('Running...');
    try {
      await triggerMaturityScan();
      setScanMsg('Scan completed successfully.');
    } catch {
      setScanMsg('Scan failed.');
    }
    setTimeout(() => setScanMsg(''), 3000);
  };

  const grouped = alertTypes.reduce((acc, type) => {
    acc[type] = configs.filter(c => c.alert_type === type);
    return acc;
  }, {});

  if (loading) return <div className="flex justify-center items-center h-96 text-gray-400">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Link to="/admin" className="text-blue-700 hover:underline text-sm">&larr; Back</Link>
            <h1 className="text-2xl font-bold text-gray-800">Alert Settings</h1>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleScan}
              className="text-sm border border-blue-200 text-blue-700 px-4 py-2 rounded-lg hover:bg-blue-50 transition font-medium">
              Run Maturity Scan Now
            </button>
            {scanMsg && <span className="text-sm text-green-600 font-medium">{scanMsg}</span>}
          </div>
        </div>

        <p className="text-gray-500 text-sm mb-6">
          Configure when automated alerts fire. The scheduler runs daily at 8:00 AM and uses these thresholds
          to generate notifications and escalations.
        </p>

        <div className="space-y-6">
          {alertTypes.map(type => {
            const info = alertTypeLabels[type];
            const items = grouped[type] || [];
            return (
              <div key={type} className="bg-white rounded-xl border shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${info.color}`}>{info.label}</span>
                    <span className="text-sm text-gray-500">{info.desc}</span>
                  </div>
                  <span className="text-xs text-gray-400">{items.length} threshold{items.length !== 1 ? 's' : ''}</span>
                </div>

                {items.length === 0 ? (
                  <p className="text-sm text-gray-400 py-2">No thresholds configured.</p>
                ) : (
                  <div className="space-y-2">
                    {items.map(c => (
                      <div key={c.id} className={`flex items-center justify-between p-3 rounded-lg border ${c.is_active ? 'bg-white' : 'bg-gray-50 opacity-60'}`}>
                        <div className="flex items-center gap-3">
                          <button onClick={() => handleToggle(c)}
                            className={`w-10 h-5 rounded-full relative transition ${c.is_active ? 'bg-green-500' : 'bg-gray-300'}`}>
                            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${c.is_active ? 'left-5' : 'left-0.5'}`} />
                          </button>
                          <span className="text-sm font-medium text-gray-800">
                            {c.days_before} days before
                          </span>
                          {!c.is_active && <span className="text-xs text-gray-400">(disabled)</span>}
                        </div>
                        <div className="flex items-center gap-2">
                          <button onClick={() => startEdit(c)}
                            className="text-xs text-blue-700 border border-blue-200 px-3 py-1 rounded-lg hover:bg-blue-50 transition">
                            Edit
                          </button>
                          <button onClick={() => handleDelete(c.id)}
                            className="text-xs text-red-600 border border-red-200 px-3 py-1 rounded-lg hover:bg-red-50 transition">
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-6">
          {!showForm ? (
            <button onClick={() => { resetForm(); setShowForm(true); }}
              className="bg-blue-900 text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-blue-800 transition text-sm">
              + Add Alert Threshold
            </button>
          ) : (
            <div className="bg-white rounded-xl border shadow-sm p-6">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">
                {editId ? 'Edit Alert Threshold' : 'New Alert Threshold'}
              </h2>
              {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4">{error}</div>}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Alert Type *</label>
                    <select required value={form.alert_type}
                      onChange={e => setForm(p => ({ ...p, alert_type: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option value="">Select type</option>
                      {alertTypes.map(t => (
                        <option key={t} value={t}>{alertTypeLabels[t].label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Days Before *</label>
                    <input type="number" required min="1" max="365" value={form.days_before}
                      onChange={e => setForm(p => ({ ...p, days_before: parseInt(e.target.value) || '' }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g. 30" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="is-active" checked={form.is_active}
                    onChange={e => setForm(p => ({ ...p, is_active: e.target.checked }))}
                    className="rounded border-gray-300" />
                  <label htmlFor="is-active" className="text-sm text-gray-700">Active</label>
                </div>
                <div className="flex gap-3">
                  <button type="submit" disabled={saving}
                    className="bg-blue-900 text-white px-5 py-2 rounded-lg font-semibold hover:bg-blue-800 transition disabled:opacity-50 text-sm">
                    {saving ? 'Saving...' : editId ? 'Update' : 'Create'}
                  </button>
                  <button type="button" onClick={resetForm}
                    className="border border-gray-300 text-gray-600 px-5 py-2 rounded-lg font-semibold hover:bg-gray-50 transition text-sm">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
