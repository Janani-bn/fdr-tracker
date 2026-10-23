import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAuditLogs } from '../api';
import { exportToCSV } from '../utils/exportCsv';

const actionLabels = {
  user_registered: 'User Registered',
  user_login: 'User Login',
  fdr_submitted: 'FDR Submitted',
  fdr_status_update: 'Status Update',
  fdr_flagged: 'FDR Flagged',
  fdr_unflagged: 'FDR Unflagged',
  bank_verification: 'Bank Verification',
  document_download: 'Document Download',
  release_request_submitted: 'Release Request',
  release_request_reviewed: 'Release Review',
  trigger_maturity_scan: 'Maturity Scan Triggered',
};

export default function AuditLog() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({ action: '', entity_type: '', limit: 50, offset: 0 });
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    getAuditLogs(filters)
      .then(r => { setLogs(r.data.logs); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filters]);

  const handleExport = () => {
    exportToCSV(logs, [
      { label: 'Timestamp', key: r => new Date(r.created_at).toLocaleString() },
      { label: 'User', key: 'user_name' },
      { label: 'Email', key: 'user_email' },
      { label: 'Role', key: 'user_role' },
      { label: 'Action', key: r => actionLabels[r.action] || r.action },
      { label: 'Entity Type', key: 'entity_type' },
      { label: 'Entity ID', key: 'entity_id' },
      { label: 'Details', key: r => JSON.stringify(r.details) },
      { label: 'IP Address', key: 'ip_address' },
    ], 'audit_logs');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Link to="/admin" className="text-blue-700 hover:underline text-sm">&larr; Back</Link>
            <h1 className="text-2xl font-bold text-gray-800">Audit Trail</h1>
            <span className="text-sm text-gray-400">{total} total records</span>
          </div>
          <button onClick={handleExport}
            className="text-sm bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition font-medium">
            Export CSV
          </button>
        </div>

        <div className="bg-white rounded-xl border shadow-sm p-4 mb-4 flex gap-3 flex-wrap items-center">
          <select value={filters.action} onChange={e => setFilters({ ...filters, action: e.target.value, offset: 0 })}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Actions</option>
            {Object.entries(actionLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select value={filters.entity_type} onChange={e => setFilters({ ...filters, entity_type: e.target.value, offset: 0 })}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Entities</option>
            <option value="fdr">FDR</option>
            <option value="user">User</option>
            <option value="release_request">Release Request</option>
            <option value="system">System</option>
          </select>
        </div>

        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          {loading ? (
            <div className="text-center py-12 text-gray-400">Loading...</div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12 text-gray-400">No audit logs found.</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  {['Timestamp', 'User', 'Role', 'Action', 'Entity', 'Details', 'IP'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <tr key={log.id} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-800">{log.user_name || 'System'}</p>
                      <p className="text-xs text-gray-400">{log.user_email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                        {log.user_role || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-gray-700">{actionLabels[log.action] || log.action}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {log.entity_type}{log.entity_id ? ` #${log.entity_id}` : ''}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 max-w-xs truncate">
                      {log.details ? Object.entries(log.details).map(([k, v]) =>
                        v ? `${k}: ${v}` : null
                      ).filter(Boolean).join(', ') : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">{log.ip_address || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {total > filters.limit && (
          <div className="flex items-center justify-between mt-4">
            <p className="text-sm text-gray-500">
              Showing {filters.offset + 1}–{Math.min(filters.offset + filters.limit, total)} of {total}
            </p>
            <div className="flex gap-2">
              <button
                disabled={filters.offset === 0}
                onClick={() => setFilters(f => ({ ...f, offset: Math.max(0, f.offset - f.limit) }))}
                className="px-3 py-1.5 text-sm border rounded-lg hover:bg-gray-50 disabled:opacity-40">
                Previous
              </button>
              <button
                disabled={filters.offset + filters.limit >= total}
                onClick={() => setFilters(f => ({ ...f, offset: f.offset + f.limit }))}
                className="px-3 py-1.5 text-sm border rounded-lg hover:bg-gray-50 disabled:opacity-40">
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
