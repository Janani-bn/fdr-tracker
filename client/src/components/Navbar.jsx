import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getNotifications, markNotificationsRead } from '../api';

const ADMIN_ROLES = ['aicte_admin', 'verifier', 'approver', 'super_admin'];
const STANDALONE = ['/login', '/register'];

/* Generic placeholder crest — NOT the AICTE emblem */
function GenericCrest() {
  const teeth = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <svg viewBox="0 0 56 56" width="50" height="50" aria-hidden="true">
      <circle cx="28" cy="28" r="27" fill="white" stroke="#1b3a75" strokeWidth="2" />
      {teeth.map(deg => (
        <rect
          key={deg}
          x="25.5" y="1.5"
          width="5" height="8"
          rx="1.5"
          fill="#1b3a75"
          transform={`rotate(${deg} 28 28)`}
        />
      ))}
      {/* White fill covers inner portion of gear teeth */}
      <circle cx="28" cy="28" r="20" fill="white" />
      <circle cx="28" cy="28" r="20" fill="none" stroke="#1b3a75" strokeWidth="1.5" />
      {/* Navy centre disc */}
      <circle cx="28" cy="28" r="13" fill="#1b3a75" />
      {/* Two chevrons — white, decorative */}
      <polyline
        points="22,31 28,24 34,31"
        stroke="white" strokeWidth="2.5" fill="none"
        strokeLinecap="round" strokeLinejoin="round"
      />
      <polyline
        points="22,35.5 28,28.5 34,35.5"
        stroke="white" strokeWidth="2.5" fill="none"
        strokeLinecap="round" strokeLinejoin="round"
        opacity="0.5"
      />
    </svg>
  );
}

/* Single nav item — supports optional dropdown children */
function NavItem({ item, currentPath }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handler = e => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const isActive = item.children
    ? item.children.some(c => currentPath === c.to || currentPath.startsWith(c.to + '/'))
    : currentPath === item.to || currentPath.startsWith(item.to + '/');

  const activeClass = 'bg-[#f2b01e] text-[#14305f] font-bold';
  const baseClass = 'text-white hover:bg-[#14305f]';

  if (item.children) {
    return (
      <div ref={ref} className="relative flex items-stretch">
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          className={`flex items-center gap-1.5 px-5 py-3.5 text-sm font-medium transition-colors ${isActive ? activeClass : baseClass}`}
        >
          {item.label}
          <svg
            className={`w-3 h-3 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        {open && (
          <div className="absolute top-full left-0 bg-white border border-gray-200 shadow-lg z-50 min-w-[200px]">
            {item.children.map(child => (
              <Link
                key={child.to}
                to={child.to}
                onClick={() => setOpen(false)}
                className={`block px-4 py-2.5 text-sm border-b border-gray-100 last:border-0 transition-colors
                  ${currentPath === child.to
                    ? 'bg-blue-50 text-[#1b3a75] font-semibold'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-[#1b3a75]'}`}
              >
                {child.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      to={item.to}
      className={`flex items-center px-5 py-3.5 text-sm font-medium transition-colors ${isActive ? activeClass : baseClass}`}
    >
      {item.label}
    </Link>
  );
}

export default function Navbar() {
  /* All hooks must be called before any early return */
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (user) {
      getNotifications().then(r => setNotifications(r.data)).catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    setMobileOpen(false);
    setShowNotif(false);
  }, [location.pathname]);

  const handleLogout = () => { logout(); navigate('/login'); };

  const unread = notifications.filter(n => !n.is_read).length;

  const toggleNotif = () => {
    setShowNotif(v => !v);
    if (!showNotif && unread > 0) {
      markNotificationsRead().then(() =>
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
      );
    }
  };

  /* Return null for standalone pages — after all hooks */
  if (STANDALONE.includes(location.pathname)) return null;

  const isAdmin = user && ADMIN_ROLES.includes(user.role);

  const institutionNav = [
    { label: 'Dashboard', to: '/dashboard' },
    {
      label: 'FDR Records',
      children: [
        { label: 'My FDRs', to: '/dashboard' },
        { label: 'Submit New FDR', to: '/submit' },
      ],
    },
    { label: 'Notifications', to: '/notifications' },
  ];

  const staffNav = [
    { label: 'Dashboard', to: '/admin' },
    { label: 'Risk Queue', to: '/admin/risk-queue' },
    { label: 'Release Requests', to: '/admin/release-requests' },
    { label: 'Audit Log', to: '/admin/audit-log' },
    { label: 'Alert Settings', to: '/admin/alert-settings' },
    ...(user?.role === 'aicte_admin' ? [{ label: 'Reports', to: '/reports' }] : []),
  ];

  const navItems = user ? (isAdmin ? staffNav : institutionNav) : [];

  return (
    <header className="relative z-50">
      {/* 1 ── Top accent strip */}
      <div className="flex" style={{ height: '6px' }}>
        <div className="flex-1" style={{ background: '#1b3a75' }} />
        <div style={{ width: '96px', background: '#f2b01e' }} />
      </div>

      {/* 2 ── White header: crest + title + account controls */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-screen-xl mx-auto flex items-center gap-4 px-6 py-3">
          <GenericCrest />
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold leading-tight" style={{ color: '#1b3a75' }}>
              AICTE FDR Portal
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">Security Deposit Management System</p>
          </div>

          {user ? (
            <>
              {/* Desktop: name + role + sign-out in white header */}
              <div className="hidden lg:flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-semibold leading-tight" style={{ color: '#1b3a75' }}>{user.name}</p>
                  <p className="text-xs text-gray-400 capitalize mt-0.5">{user.role.replace(/_/g, ' ')}</p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-sm font-semibold px-4 py-1.5 rounded border-2 transition-colors hover:bg-gray-50 whitespace-nowrap"
                  style={{ borderColor: '#1b3a75', color: '#1b3a75' }}
                >
                  Sign out
                </button>
              </div>
              {/* Mobile: hamburger toggle */}
              <button
                type="button"
                onClick={() => setMobileOpen(o => !o)}
                className="lg:hidden p-2 rounded hover:bg-gray-100 transition-colors"
                aria-label="Toggle navigation"
              >
                <svg className="w-5 h-5" style={{ color: '#1b3a75' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {mobileOpen
                    ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />}
                </svg>
              </button>
            </>
          ) : (
            /* Signed-out: Login (yellow) + Sign up (outlined) */
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="text-sm font-bold px-4 py-1.5 rounded transition-colors whitespace-nowrap"
                style={{ background: '#f2b01e', color: '#14305f' }}
              >
                Login
              </Link>
              <Link
                to="/register"
                className="hidden sm:inline-flex text-sm font-semibold px-4 py-1.5 rounded border-2 transition-colors hover:bg-gray-50 whitespace-nowrap"
                style={{ borderColor: '#1b3a75', color: '#1b3a75' }}
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* 3 ── Navy nav bar (desktop) */}
      {user && (
        <nav className="hidden lg:block" style={{ background: '#1b3a75' }}>
          <div className="max-w-screen-xl mx-auto flex items-stretch">
            {navItems.map(item => (
              <NavItem key={item.label} item={item} currentPath={location.pathname} />
            ))}

            {/* Right: notifications + identity + sign-out */}
            <div className="ml-auto flex items-center gap-1 pr-3">
              {/* Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={toggleNotif}
                  className="p-2.5 hover:bg-[#14305f] rounded transition-colors relative"
                  aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
                  style={{ color: 'rgba(255,255,255,0.7)' }}
                >
                  <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  {unread > 0 && (
                    <span
                      className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                      style={{ background: '#f2b01e' }}
                    />
                  )}
                </button>

                {showNotif && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowNotif(false)} />
                    <div className="absolute right-0 top-full mt-1 w-72 bg-white border border-gray-200 shadow-lg z-50 overflow-hidden">
                      <div className="px-4 py-2.5 flex items-center justify-between" style={{ background: '#1b3a75' }}>
                        <span className="text-sm font-semibold text-white">Notifications</span>
                        <Link to="/notifications" onClick={() => setShowNotif(false)}
                          className="text-xs font-medium hover:underline" style={{ color: '#f2b01e' }}>
                          View all
                        </Link>
                      </div>
                      <div className="max-h-72 overflow-y-auto">
                        {notifications.length === 0
                          ? <p className="px-4 py-6 text-center text-sm text-gray-400">No notifications yet</p>
                          : notifications.slice(0, 5).map(n => (
                            <div key={n.id}
                              className={`px-4 py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50 ${!n.is_read ? 'bg-blue-50/40' : ''}`}>
                              <p className={`text-sm ${!n.is_read ? 'font-medium text-gray-800' : 'text-gray-600'}`}>{n.message}</p>
                              <p className="text-xs text-gray-400 mt-0.5">
                                {new Date(n.created_at).toLocaleString('en-IN')}
                              </p>
                            </div>
                          ))
                        }
                      </div>
                    </div>
                  </>
                )}
              </div>

              <span className="text-xs pl-2 pr-1 truncate max-w-[160px]" style={{ color: 'rgba(255,255,255,0.55)' }}>
                {user?.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs px-3 py-1.5 hover:bg-[#14305f] rounded transition-colors whitespace-nowrap"
                style={{ color: 'rgba(255,255,255,0.65)' }}
              >
                Sign out
              </button>
            </div>
          </div>
        </nav>
      )}

      {/* Mobile nav menu */}
      {user && mobileOpen && (
        <div className="lg:hidden border-t" style={{ background: '#1b3a75', borderColor: '#14305f' }}>
          <div className="px-4 py-3 space-y-0.5">
            {navItems.map(item =>
              item.children ? (
                <div key={item.label}>
                  <p className="px-3 py-2 text-sm font-semibold" style={{ color: 'rgba(255,255,255,0.8)' }}>
                    {item.label}
                  </p>
                  {item.children.map(child => (
                    <Link
                      key={child.to}
                      to={child.to}
                      className="block px-6 py-2 text-sm rounded transition-colors hover:bg-[#14305f]"
                      style={{ color: 'rgba(255,255,255,0.7)' }}
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              ) : (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`block px-3 py-2 text-sm rounded transition-colors
                    ${location.pathname === item.to ? 'font-bold' : 'hover:bg-[#14305f]'}`}
                  style={location.pathname === item.to
                    ? { background: '#f2b01e', color: '#14305f' }
                    : { color: 'rgba(255,255,255,0.85)' }}
                >
                  {item.label}
                </Link>
              )
            )}
            <div className="pt-3 mt-2 border-t flex items-center justify-between px-3" style={{ borderColor: 'rgba(255,255,255,0.2)' }}>
              <span className="text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>{user.name}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="text-sm"
                style={{ color: 'rgba(255,255,255,0.6)' }}
              >Sign out</button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
