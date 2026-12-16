import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import type { AdminProfile } from '../../../shared/types.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { api, extractApiError } from '../../services/api.ts';
import { isSupabaseConfigured, supabase } from '../../services/supabaseClient.ts';

interface AuthStatusResponse {
  initialized: boolean;
  envConfigured: boolean;
  inviteCodeConfigured?: boolean;
}

interface AuthResponse {
  token: string;
  admin: AdminProfile;
}

export function AdminLoginPage() {
  const { isAuthenticated, setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget =
    (location.state as { from?: string } | null)?.from || '/admin/dashboard';

  const [checkingStatus, setCheckingStatus] = useState(true);
  const [initialized, setInitialized] = useState(true);
  const [inviteCodeConfigured, setInviteCodeConfigured] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [resetMessage, setResetMessage] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTarget, { replace: true });
      return;
    }
    let active = true;
    api
      .get<AuthStatusResponse>('/admin/auth/status')
      .then((res) => {
        if (active) {
          setInitialized(res.data.initialized);
          setInviteCodeConfigured(res.data.inviteCodeConfigured ?? true);
        }
      })
      .catch(() => {
        if (active) setInitialized(true);
      })
      .finally(() => {
        if (active) setCheckingStatus(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, navigate, redirectTarget]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post<AuthResponse>('/admin/auth/login', {
        email: email.trim(),
        password,
      });
      setSession(data.token, data.admin);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Admin password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = initialized ? '/admin/auth/register' : '/admin/auth/setup';
      const { data } = await api.post<AuthResponse>(endpoint, {
        name: name.trim(),
        email: email.trim(),
        password,
        inviteCode: inviteCode.trim(),
      });
      setSession(data.token, data.admin);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Could not complete admin account registration.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePasswordReset(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setResetMessage('');
    if (!supabase) return;
    setSubmitting(true);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/admin/profile`,
      });
      if (resetErr) throw new Error(resetErr.message);
      setResetMessage(
        'If an admin account exists for that email, a password reset link has been sent.'
      );
    } catch (err) {
      setError(extractApiError(err, 'Could not send password reset email.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="font-display text-2xl font-bold text-zinc-950 inline-block">
            Uyir<span className="text-red-700">Blood</span>
          </Link>
          <p className="text-sm text-zinc-600">Regional Blood Coordination Admin Console</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
          {checkingStatus ? (
            <div className="py-8 flex items-center justify-center gap-3 text-sm text-zinc-600">
              <div className="w-4 h-4 border-2 border-red-700 border-t-transparent rounded-full animate-spin" />
              <span>Checking admin status...</span>
            </div>
          ) : !initialized ? (
            <form onSubmit={handleSetup} className="space-y-4">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-zinc-50 border border-zinc-200">
                <ShieldCheck className="w-5 h-5 text-red-700 mt-0.5 shrink-0" />
                <div className="text-xs text-zinc-700 leading-relaxed">
                  <p className="font-semibold text-zinc-950">First-Run Admin Account Setup</p>
                  <p className="mt-0.5">
                    Create your initial coordinator credentials below. Once saved, this one-time
                    setup form locks automatically.
                  </p>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
                >
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Coordinator Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Regional Coordinator"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Admin Email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@uyirblood.org.in"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Choose Password (min 8 chars) *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Confirm Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 min-h-[48px] bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                {submitting ? 'Creating Admin Account...' : 'Claim Admin Account & Sign In'}
              </button>
            </form>
          ) : resetMode && isSupabaseConfigured ? (
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div>
                <h1 className="font-display text-xl font-bold text-zinc-950">Reset Admin Password</h1>
                <p className="text-xs text-zinc-600 mt-0.5">
                  Enter your coordinator email address to receive a password reset link.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
                >
                  {error}
                </div>
              )}

              {resetMessage && (
                <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-sm text-green-800">
                  {resetMessage}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  Admin Email Address
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@uyirblood.org.in"
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 min-h-[48px] bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                {submitting ? 'Sending Reset Link...' : 'Send Password Reset Link'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setResetMode(false);
                  setError('');
                  setResetMessage('');
                }}
                className="w-full text-xs font-medium text-zinc-600 hover:text-zinc-900 underline"
              >
                Back to Admin Sign In
              </button>
            </form>
          ) : (
            <form
              onSubmit={authMode === 'register' && isSupabaseConfigured ? handleSetup : handleLogin}
              className="space-y-4"
            >
              {isSupabaseConfigured && (
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-zinc-100 border border-zinc-200">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setError('');
                    }}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                      authMode === 'login'
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setError('');
                    }}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                      authMode === 'register'
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    Register Admin
                  </button>
                </div>
              )}

              {authMode === 'register' && isSupabaseConfigured ? (
                <>
                  <div>
                    <h1 className="font-display text-xl font-bold text-zinc-950">
                      Register Coordinator Account
                    </h1>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      Create an additional admin login using your Coordinator Invite Code.
                    </p>
                  </div>

                  {!inviteCodeConfigured && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      Set the <span className="font-mono font-semibold">ADMIN_INVITE_CODE</span>{' '}
                      secret in your Supabase Edge Functions settings to enable self-registration.
                    </div>
                  )}

                  {error && (
                    <div
                      role="alert"
                      className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
                    >
                      {error}
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                      Coordinator Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Regional Coordinator"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                      Admin Email *
                    </label>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="deenbuhari950@gmail.com"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                        Password *
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                        Confirm Password *
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                      Coordinator Invite Code *
                    </label>
                    <input
                      type="password"
                      required
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value)}
                      placeholder="Enter ADMIN_INVITE_CODE"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 min-h-[48px] bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
                  >
                    {submitting ? 'Creating Admin Account...' : 'Register Admin & Sign In'}
                  </button>
                </>
              ) : (
                <>
                  <div>
                    <h1 className="font-display text-xl font-bold text-zinc-950">Admin Sign In</h1>
                    <p className="text-xs text-zinc-600 mt-0.5">
                      Access blood requests, unmasked donor numbers, and verification tools.
                    </p>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
                    >
                      {error}
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@uyirblood.org.in"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-sm font-medium text-zinc-800">Password</label>
                      {isSupabaseConfigured && (
                        <button
                          type="button"
                          onClick={() => {
                            setResetMode(true);
                            setError('');
                            setResetMessage('');
                          }}
                          className="text-xs font-medium text-red-700 hover:text-red-800"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-lg border border-zinc-300 bg-white focus:outline-none focus:border-red-700"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 min-h-[48px] bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
                  >
                    {submitting ? 'Signing In...' : 'Sign In to Dashboard'}
                  </button>
                </>
              )}
            </form>
          )}
        </div>

        <p className="text-center text-xs text-zinc-500">
          <Link to="/" className="hover:text-zinc-900 underline">
            Return to Public Blood Donor Directory
          </Link>
        </p>
      </div>
    </div>
  );
}
