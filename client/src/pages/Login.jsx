import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ADMIN_ROLES = ['aicte_admin', 'verifier', 'approver', 'super_admin'];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      navigate(ADMIN_ROLES.includes(user.role) ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen">

      {/* ══════════════════════════════════════════════════════════════
          Left photo panel — desktop only (lg+)
          Photo: Timothy A. Gonsalves, Wikimedia Commons, CC BY-SA 4.0
          Source: https://commons.wikimedia.org/wiki/File:Front_AICTE_Head_Office_Delhi_Jan26_A7C_07986-7_PanoPg.jpg
          Licence: https://creativecommons.org/licenses/by-sa/4.0/
          Changes: used as full-height CSS background-image with object
                   positioning; dark navy gradient overlay applied on top;
                   image is resized and cropped by the browser.
          ══════════════════════════════════════════════════════════════ */}
      <div
        className="hidden lg:flex lg:w-[54%] relative flex-col overflow-hidden"
        aria-hidden="false"
        style={{
          backgroundImage: 'url(/aicte_hq_panorama_web.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center 35%',
        }}
      >
        {/* Dark navy gradient overlay — keeps sky readable and text legible */}
        <div
          className="absolute inset-0"
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(to bottom, rgba(10,22,44,0.55) 0%, rgba(7,16,34,0.88) 100%)',
            pointerEvents: 'none',
          }}
        />

        {/* Content stacked to the bottom-left */}
        <div className="relative z-10 flex flex-col h-full px-10 py-10">
          {/* Spacer pushes text to bottom */}
          <div className="flex-1" />

          {/* Portal heading — wording matches what the app already uses */}
          <div className="mb-5">
            <h2
              className="text-[2rem] font-extrabold text-white leading-tight tracking-tight"
              style={{ textShadow: '0 2px 14px rgba(0,0,0,0.55)' }}
            >
              AICTE FDR Portal
            </h2>
            <p
              className="text-white/75 text-base mt-2 font-medium"
              style={{ textShadow: '0 1px 6px rgba(0,0,0,0.5)' }}
            >
              Security Deposit Management System
            </p>
          </div>

        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          Mobile banner — visible only below lg, collapses photo panel
          ══════════════════════════════════════════════════════════════ */}
      <div
        className="lg:hidden py-7 px-6 text-white"
        style={{ background: 'linear-gradient(135deg, #0f2447 0%, #1f4a8a 100%)' }}
      >
        <h2 className="text-xl font-extrabold tracking-tight">AICTE FDR Portal</h2>
        <p className="text-white/70 text-sm mt-1">Security Deposit Management System</p>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          Right form panel — form logic, fields and validation unchanged
          ══════════════════════════════════════════════════════════════ */}
      <div className="flex-1 flex items-center justify-center bg-white px-8 py-12">
        <div className="w-full max-w-sm">

          {/* Desktop heading */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Sign in</h1>
            <p className="text-slate-500 text-sm mt-1">
              Enter your credentials to access your account
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm p-3 rounded-lg mb-5">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </div>
          )}

          {/* Form — unchanged logic, unchanged fields and validation */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1f4a8a] focus:border-transparent hover:border-slate-400 transition-colors"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1f4a8a] focus:border-transparent hover:border-slate-400 transition-colors"
                placeholder="Enter your password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#1f4a8a] hover:bg-[#173a6e] text-white py-2.5 rounded-lg font-semibold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[#1f4a8a] focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg
                    className="animate-spin motion-reduce:animate-none w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle className="opacity-25" cx="12" cy="12" r="10"
                      stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in…
                </span>
              ) : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-500">
              New institution?{' '}
              <Link
                to="/register"
                className="text-[#1f4a8a] font-semibold hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1f4a8a] rounded"
              >
                Register here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
