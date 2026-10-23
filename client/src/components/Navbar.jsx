import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getNotifications, markNotificationsRead } from '../api';

const ADMIN_ROLES = ['aicte_admin', 'verifier', 'approver', 'super_admin'];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);

  useEffect(() => {
    if (user) {
      getNotifications().then(res => setNotifications(res.data)).catch(() => {});
    }
  }, [user]);

  const handleLogout = () => { logout(); navigate('/login'); };

  const unread = notifications.filter(n => !n.is_read).length;

  const toggleNotif = () => {
    setShowNotif(!showNotif);
    if (!showNotif && unread > 0) {
      markNotificationsRead().then(() => setNotifications(prev => prev.map(n => ({ ...n, is_read: true }))));
    }
  };

  return (
    <nav className="bg-blue-900 text-white px-6 py-4 flex items-center justify-between shadow-md">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
          <span className="text-blue-900 font-bold text-sm">A</span>
        </div>
        <span className="font-bold text-lg">AICTE FDR Portal</span>
      </div>

      {user && (
        <div className="flex items-center gap-4">
          <Link
            to={ADMIN_ROLES.includes(user.role) ? '/admin' : '/dashboard'}
            className="text-sm hover:text-blue-200 transition"
          >
            {ADMIN_ROLES.includes(user.role) ? 'Dashboard' : 'My FDRs'}
          </Link>
          {ADMIN_ROLES.includes(user.role) && (
            <>
              <Link to="/admin/release-requests" className="text-sm hover:text-blue-200 transition">Releases</Link>
              <Link to="/admin/audit-log" className="text-sm hover:text-blue-200 transition">Audit Log</Link>
              <Link to="/admin/alert-settings" className="text-sm hover:text-blue-200 transition">Alerts</Link>
            </>
          )}

          <div className="relative">
            <button onClick={toggleNotif} className="relative p-1">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                  {unread}
                </span>
              )}
            </button>

            {showNotif && (
              <div className="absolute right-0 mt-2 w-80 bg-white text-gray-800 rounded-lg shadow-xl z-50 max-h-80 overflow-y-auto">
                <div className="p-3 border-b font-semibold text-sm flex items-center justify-between">
                  <span>Notifications</span>
                  <Link to="/notifications" onClick={() => setShowNotif(false)}
                    className="text-xs text-blue-600 hover:underline">View all</Link>
                </div>
                {notifications.length === 0 ? (
                  <div className="p-4 text-sm text-gray-500">No notifications</div>
                ) : (
                  notifications.slice(0, 5).map(n => (
                    <div key={n.id} className={`p-3 text-sm border-b ${n.is_read ? 'bg-white' : 'bg-blue-50'}`}>
                      {n.message}
                      <div className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</div>
                    </div>
                  ))
                )}
                {notifications.length > 5 && (
                  <Link to="/notifications" onClick={() => setShowNotif(false)}
                    className="block text-center text-sm text-blue-600 py-3 hover:bg-gray-50 transition">
                    View all {notifications.length} notifications
                  </Link>
                )}
              </div>
            )}
          </div>

          <span className="text-sm text-blue-200">{user.name}</span>
          <button onClick={handleLogout} className="text-sm bg-red-600 hover:bg-red-700 px-3 py-1 rounded transition">
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}
