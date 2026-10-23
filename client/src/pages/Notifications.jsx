import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getNotifications, markNotificationsRead } from '../api';
import { useAuth } from '../context/AuthContext';

const ADMIN_ROLES = ['aicte_admin', 'verifier', 'approver', 'super_admin'];

export default function Notifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    getNotifications()
      .then(r => setNotifications(r.data))
      .finally(() => setLoading(false));
  }, []);

  const handleMarkRead = () => {
    markNotificationsRead().then(() =>
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    );
  };

  const unread = notifications.filter(n => !n.is_read).length;
  const filtered = filter === 'unread'
    ? notifications.filter(n => !n.is_read)
    : notifications;

  if (loading) return <div className="flex justify-center items-center h-96 text-gray-400">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Link to={ADMIN_ROLES.includes(user.role) ? '/admin' : '/dashboard'}
              className="text-blue-700 hover:underline text-sm">&larr; Back</Link>
            <h1 className="text-2xl font-bold text-gray-800">Notifications</h1>
            {unread > 0 && (
              <span className="text-xs bg-red-100 text-red-700 font-semibold px-2.5 py-1 rounded-full">
                {unread} unread
              </span>
            )}
          </div>
          {unread > 0 && (
            <button onClick={handleMarkRead}
              className="text-sm text-blue-700 border border-blue-200 px-4 py-1.5 rounded-lg hover:bg-blue-50 transition font-medium">
              Mark all read
            </button>
          )}
        </div>

        <div className="flex gap-2 mb-4">
          {[
            { key: 'all', label: `All (${notifications.length})` },
            { key: 'unread', label: `Unread (${unread})` },
          ].map(f => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition
                ${filter === f.key ? 'bg-blue-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              {f.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="text-center text-gray-400 py-16">
            <p className="text-lg">{filter === 'unread' ? 'No unread notifications.' : 'No notifications yet.'}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(n => (
              <div key={n.id}
                className={`bg-white rounded-xl border shadow-sm p-4 transition ${!n.is_read ? 'border-l-4 border-l-blue-500 bg-blue-50' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className={`text-sm ${!n.is_read ? 'font-semibold text-gray-800' : 'text-gray-700'}`}>
                      {n.message}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</p>
                  </div>
                  {n.fdr_id && (
                    <Link to={`/fdr/${n.fdr_id}`}
                      className="text-xs text-blue-700 border border-blue-200 px-3 py-1 rounded-lg hover:bg-blue-50 transition whitespace-nowrap">
                      View FDR
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
