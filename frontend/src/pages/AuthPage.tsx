import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Lock, Mail, Shield, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthPageProps {
  mode: 'login' | 'register';
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode }) => {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [portalRole, setPortalRole] = useState<'operator' | 'admin'>('operator');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handlePortalSwitch = (role: 'operator' | 'admin') => {
    setPortalRole(role);
    setError(null);
    if (mode === 'login') {
      if (role === 'admin' && !email) setEmail('admin@roboguard.io');
      if (role === 'operator' && email === 'admin@roboguard.io') setEmail('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password);
      }
      navigate('/app');
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-industrial-grid flex min-h-screen flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Overview
        </Link>

        <div className="bg-industrial-card rounded-2xl p-8">
          <div className="flex items-center gap-3">
            <div className="glow-orange-sm flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF6B1A] font-mono text-sm font-black text-white">
              RG
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">
                {mode === 'login' ? 'Control Center Sign In' : 'Create Operator Account'}
              </h1>
              <p className="font-mono text-[11px] text-slate-400">
                QNX ROBOGUARD ACCESS PORTAL
              </p>
            </div>
          </div>

          {/* Operator / Administrator Mode Tabs */}
          <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-[#222834] bg-[#0D1015] p-1">
            <button
              type="button"
              onClick={() => handlePortalSwitch('operator')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                portalRole === 'operator'
                  ? 'bg-[#FF6B1A] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserIcon className="h-3.5 w-3.5" /> Operator
            </button>
            <button
              type="button"
              onClick={() => handlePortalSwitch('admin')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                portalRole === 'admin'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Shield className="h-3.5 w-3.5" /> Administrator
            </button>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'register' && portalRole === 'admin' ? (
            <div className="mt-5 space-y-4 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4 text-xs text-slate-200">
              <div className="font-semibold text-cyan-300">
                Administrator Accounts Are Restricted
              </div>
              <p className="leading-relaxed text-slate-300">
                For industrial security, public registration only creates{' '}
                <strong className="text-white">Operator</strong> accounts. Administrator accounts
                are provisioned via <code className="font-mono text-cyan-300">npm run seed</code>{' '}
                using <code className="font-mono text-cyan-300">.env</code> credentials or promoted
                by an existing Administrator in Settings.
              </p>
              <div className="flex gap-2">
                <Link
                  to="/login"
                  className="rounded-lg bg-cyan-600 px-3.5 py-2 font-semibold text-white hover:bg-cyan-500"
                >
                  Go to Admin Sign In
                </Link>
                <button
                  type="button"
                  onClick={() => handlePortalSwitch('operator')}
                  className="rounded-lg border border-[#222834] bg-[#141820] px-3.5 py-2 font-medium text-slate-200 hover:text-white"
                >
                  Register as Operator
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'login' && (
                <div className="rounded-lg border border-[#222834] bg-[#0D1015] px-3 py-2 text-[11px] text-slate-400">
                  {portalRole === 'admin'
                    ? 'Sign in with your Administrator credentials to access Asset Management, System Diagnostics, and User Roles.'
                    : 'Sign in with your Operator credentials to monitor motors, enter sensor readings, and run AI diagnostics.'}
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Mercer"
                      className="w-full rounded-xl border border-[#222834] bg-[#0D1015] py-2.5 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-[#FF6B1A] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      portalRole === 'admin' ? 'admin@roboguard.io' : 'operator@roboguard.io'
                    }
                    className="w-full rounded-xl border border-[#222834] bg-[#0D1015] py-2.5 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-[#FF6B1A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#222834] bg-[#0D1015] py-2.5 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-[#FF6B1A] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`mt-2 w-full rounded-xl py-2.5 text-sm font-semibold text-white transition disabled:opacity-50 ${
                  portalRole === 'admin'
                    ? 'bg-cyan-600 hover:bg-cyan-500'
                    : 'glow-orange-sm bg-[#FF6B1A] hover:bg-[#ff7f3a]'
                }`}
              >
                {submitting
                  ? 'Authenticating...'
                  : mode === 'login'
                  ? `Sign In as ${portalRole === 'admin' ? 'Administrator' : 'Operator'}`
                  : 'Create Operator Account'}
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-[#222834] pt-4 text-center text-xs text-slate-400">
            {mode === 'login' ? (
              <>
                New plant operator?{' '}
                <Link to="/register" className="font-semibold text-[#FF6B1A] hover:underline">
                  Register Operator Account
                </Link>
              </>
            ) : (
              <>
                Already registered?{' '}
                <Link to="/login" className="font-semibold text-[#FF6B1A] hover:underline">
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
