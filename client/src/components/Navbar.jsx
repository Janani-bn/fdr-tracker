import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getNotifications, markNotificationsRead } from '../api';

const ADMIN_ROLES = ['aicte_admin', 'verifier', 'approver', 'super_admin'];

const ROLE_BADGE = {
  aicte_admin: { label: 'Admin', color: 'bg-amber-400/20 text-amber-200' },
  verifier: { label: 'Verifier', color: 'bg-cyan-400/20 text-cyan-200' },
  approver: { label: 'Approver', color: 'bg-emerald-400/20 text-emerald-200' },
  super_admin: { label: 'Super Admin', color: 'bg-rose-400/20 text-rose-200' },
  institution: { label: 'Institution', color: 'bg-indigo-400/20 text-indigo-200' },
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (user) {
      getNotifications().then(res => setNotifications(res.data)).catch(() => {});
    }
  }, [user]);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const handleLogout = () => { logout(); navigate('/login'); };

  const unread = notifications.filter(n => !n.is_read).length;

  const toggleNotif = () => {
    setShowNotif(!showNotif);
    if (!showNotif && unread > 0) {
      markNotificationsRead().then(() => setNotifications(prev => prev.map(n => ({ ...n, is_read: true }))));
    }
  };

  const isAdmin = user && ADMIN_ROLES.includes(user.role);
  const badge = user ? ROLE_BADGE[user.role] : null;

  const navLinks = isAdmin
    ? [
        { to: '/admin', label: 'Dashboard' },
        { to: '/admin/release-requests', label: 'Releases' },
        { to: '/admin/audit-log', label: 'Audit Log' },
        { to: '/admin/alert-settings', label: 'Alerts' },
      ]
    : user
    ? [{ to: '/dashboard', label: 'My FDRs' }]
    : [];

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-gradient-to-r from-indigo-800 via-blue-900 to-slate-900 text-white shadow-lg shadow-blue-900/20 relative z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/20 group-hover:bg-white/20 transition-all duration-300">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div className="hidden sm:block">
              <p className="font-bold text-base leading-tight tracking-wide">AICTE FDR Portal</p>
              <p className="text-[10px] text-blue-300/70 font-medium tracking-wider uppercase">Security Deposit Management</p>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          {user && (
            <div className="hidden md:flex items-center gap-1">
              {navLinks.map(link => (
                <Link key={link.to} to={link.to}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200
                    ${isActive(link.to)
                      ? 'bg-white/15 text-white shadow-inner'
                      : 'text-blue-200 hover:bg-white/10 hover:text-white'}`}>
                  {link.label}
                </Link>
              ))}
            </div>
          )}

          {/* Right Section */}
          {user && (
            <div className="flex items-center gap-3">
              {/* Notifications */}
              <div className="relative">
                <button onClick={toggleNotif}
                  className={`relative p-2 rounded-lg transition-all duration-200 hover:bg-white/10 ${showNotif ? 'bg-white/15' : ''}`}>
                  <svg className="w-5 h-5 text-blue-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  {unread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-rose-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 ring-2 ring-blue-900 animate-pulse">
                      {unread}
                    </span>
                  )}
                </button>

                {showNotif && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowNotif(false)} />
                    <div className="absolute right-0 mt-2 w-80 bg-white text-gray-800 rounded-2xl shadow-2xl z-50 overflow-hidden border border-gray-100">
                      <div className="px-4 py-3 bg-gradient-to-r from-indigo-50 to-blue-50 border-b border-gray-100 flex items-center justify-between">
                        <span className="font-semibold text-sm text-gray-700">Notifications</span>
                        <Link to="/notifications" onClick={() => setShowNotif(false)}
                          className="text-xs text-indigo-600 font-medium hover:text-indigo-800 transition-colors">View all</Link>
                      </div>
                      <div className="max-h-72 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="p-6 text-center">
                            <svg className="w-8 h-8 text-gray-300 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                            </svg>
                            <p className="text-sm text-gray-400">No notifications yet</p>
                          </div>
                        ) : (
                          notifications.slice(0, 5).map(n => (
                            <div key={n.id} className={`px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors ${!n.is_read ? 'bg-indigo-50/50' : ''}`}>
                              <div className="flex items-start gap-3">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${!n.is_read ? 'bg-indigo-100' : 'bg-gray-100'}`}>
                                  <svg className={`w-4 h-4 ${!n.is_read ? 'text-indigo-500' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className={`text-sm leading-snug ${!n.is_read ? 'text-gray-800 font-medium' : 'text-gray-600'}`}>{n.message}</p>
                                  <p className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</p>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                      {notifications.length > 5 && (
                        <Link to="/notifications" onClick={() => setShowNotif(false)}
                          className="block text-center text-sm text-indigo-600 font-medium py-3 hover:bg-indigo-50 transition-colors border-t border-gray-100">
                          View all {notifications.length} notifications
                        </Link>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Profile */}
              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-white/10">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-sm font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="hidden lg:block">
                  <p className="text-sm font-medium leading-tight">{user.name}</p>
                  {badge && (
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${badge.color}`}>
                      {badge.label}
                    </span>
                  )}
                </div>
              </div>

              {/* Logout */}
              <button onClick={handleLogout}
                className="hidden sm:flex items-center gap-1.5 text-sm text-blue-300 hover:text-white hover:bg-white/10 px-3 py-1.5 rounded-lg transition-all duration-200">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Logout
              </button>

              {/* Mobile Hamburger */}
              <button onClick={() => setMobileOpen(!mobileOpen)}
                className="md:hidden p-2 rounded-lg hover:bg-white/10 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {mobileOpen
                    ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />}
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Menu */}
      {user && mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-blue-950/50 backdrop-blur-sm">
          <div className="px-4 py-3 space-y-1">
            {navLinks.map(link => (
              <Link key={link.to} to={link.to}
                className={`block px-3 py-2 rounded-lg text-sm font-medium transition-all
                  ${isActive(link.to) ? 'bg-white/15 text-white' : 'text-blue-200 hover:bg-white/10'}`}>
                {link.label}
              </Link>
            ))}
            <div className="pt-2 mt-2 border-t border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center text-xs font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-sm text-blue-200">{user.name}</span>
                {badge && <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${badge.color}`}>{badge.label}</span>}
              </div>
              <button onClick={handleLogout}
                className="text-sm text-blue-300 hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/10 transition-all">
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
