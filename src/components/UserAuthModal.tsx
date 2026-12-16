import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, Phone, ShieldCheck, User, X } from 'lucide-react';
import { registerUserWithSupabase, signInUserWithSupabase } from '../services/userAuth.ts';

interface UserAuthModalProps {
  isOpen: boolean;
  actionLabel?: string;
  defaultName?: string;
  defaultEmail?: string;
  defaultMobile?: string;
  onClose: () => void;
  onAuthenticated: () => void;
}

export function UserAuthModal({
  isOpen,
  actionLabel = 'continue',
  defaultName = '',
  defaultEmail = '',
  defaultMobile = '',
  onClose,
  onAuthenticated,
}: UserAuthModalProps) {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [fullName, setFullName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [countryCode, setCountryCode] = useState('+91');
  const [mobile, setMobile] = useState(defaultMobile);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setError('Enter your full name.');
        return;
      }
      if (!/^[6-9]\d{9}$/.test(mobile.trim())) {
        setError('Enter a valid 10-digit Indian mobile number starting with 6–9.');
        return;
      }
      if (password.length < 8 || !/[A-Z]/.test(password) || !/\d/.test(password)) {
        setError('Password must be 8+ characters with at least 1 uppercase letter and 1 number.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (!acceptedTerms) {
        setError('Please accept the Terms & Conditions and Privacy Policy.');
        return;
      }

      setSubmitting(true);
      try {
        await registerUserWithSupabase({
          fullName: fullName.trim(),
          email: email.trim(),
          mobile: mobile.trim(),
          password,
          acceptedTerms,
        });
        onAuthenticated();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to create account.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      await signInUserWithSupabase(email.trim(), password);
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] bg-zinc-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-auth-modal-title"
    >
      <div className="relative w-full max-w-md rounded-2xl bg-zinc-900 text-zinc-100 border border-zinc-700/80 shadow-2xl p-6 sm:p-7 my-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication dialog"
          className="absolute top-4 right-4 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-5 pr-8">
          <h2
            id="user-auth-modal-title"
            className="font-display text-2xl font-bold text-white tracking-tight"
          >
            {mode === 'signup' ? 'Create Your Account' : 'Sign In'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400">
            {mode === 'signup'
              ? `Create a verified UyirBlood account to ${actionLabel}.`
              : `Sign in to your UyirBlood account to ${actionLabel}.`}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-950/70 border border-red-800/80 text-xs sm:text-sm text-red-200"
            >
              {error}
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-zinc-200 mb-1.5">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-zinc-800/80 border border-zinc-700 text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-200 mb-1.5">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-zinc-800/80 border border-zinc-700 text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-zinc-200 mb-1.5">
                Mobile Number (India +91 default)
              </label>
              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-5">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    aria-label="Country code"
                    className="w-full px-3 py-2.5 min-h-[44px] text-xs sm:text-sm rounded-xl bg-zinc-800/80 border border-zinc-700 text-white focus:outline-none focus:border-red-500"
                  >
                    <option value="+91">India (+91)</option>
                  </select>
                </div>
                <div className="col-span-7 relative">
                  <Phone className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210 (10 digits)"
                    className="w-full pl-9 pr-3 py-2.5 min-h-[44px] text-sm font-mono rounded-xl bg-zinc-800/80 border border-zinc-700 text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-200 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === 'signup' ? '8+ chars, 1 uppercase, 1 number' : 'Enter your password'
                }
                className="w-full pl-10 pr-10 py-2.5 min-h-[44px] text-sm rounded-xl bg-zinc-800/80 border border-zinc-700 text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-medium text-zinc-200 mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-zinc-800/80 border border-zinc-700 text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <label className="flex items-start gap-3 p-3 rounded-xl bg-zinc-800/60 border border-zinc-700/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-red-600 rounded shrink-0"
                />
                <span className="text-xs text-zinc-300 leading-relaxed">
                  I accept the UyirBlood{' '}
                  <a
                    href="/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-white underline hover:text-red-400"
                  >
                    Terms &amp; Conditions
                  </a>{' '}
                  and{' '}
                  <a
                    href="/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-white underline hover:text-red-400"
                  >
                    Privacy Policy
                  </a>
                </span>
              </label>
            </>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 min-h-[48px] bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors"
          >
            {submitting
              ? mode === 'signup'
                ? 'Creating Account...'
                : 'Signing In...'
              : mode === 'signup'
                ? 'Create Account'
                : 'Sign In'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-zinc-800 text-center space-y-2.5">
          <p className="text-xs text-zinc-400">
            {mode === 'signup' ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'signup' ? 'signin' : 'signup');
                setError('');
              }}
              className="font-semibold text-white hover:text-red-400 underline"
            >
              {mode === 'signup' ? 'Sign in' : 'Create Account'}
            </button>
          </p>
          <p className="inline-flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>User registration only · Protected by Supabase Auth &amp; RLS</span>
          </p>
        </div>
      </div>
    </div>
  );
}
