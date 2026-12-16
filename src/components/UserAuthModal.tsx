import React, { useCallback, useEffect, useRef, useState } from 'react';
import { KeyRound, Mail, ShieldCheck, X } from 'lucide-react';
import { supabase } from '../services/supabaseClient.ts';
import { sendEmailVerificationOtp, verifyEmailOtp } from '../services/userAuth.ts';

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
  defaultEmail = '',
  onClose,
  onAuthenticated,
}: UserAuthModalProps) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState(defaultEmail);
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const completedRef = useRef(false);

  const completeOnce = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onAuthenticated();
  }, [onAuthenticated]);

  useEffect(() => {
    if (!isOpen || !supabase) return;
    completedRef.current = false;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        completeOnce();
      }
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, [isOpen, completeOnce]);

  if (!isOpen) return null;

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      await sendEmailVerificationOtp(cleanEmail);
      setStep('code');
      setInfo(`Verification email sent to ${cleanEmail}. Enter the code below (or click the link in your email).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send verification code.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const cleanCode = code.trim();
    if (cleanCode.length < 6) {
      setError('Enter the verification code sent to your email.');
      return;
    }

    setSubmitting(true);
    try {
      await verifyEmailOtp(email, cleanCode);
      completeOnce();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired verification code.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      await sendEmailVerificationOtp(email);
      setInfo(`A new verification email was sent to ${email.trim().toLowerCase()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resend code right now.');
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
          aria-label="Close email verification dialog"
          className="absolute top-4 right-4 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-5 pr-8">
          <h2
            id="user-auth-modal-title"
            className="font-display text-2xl font-bold text-white tracking-tight"
          >
            {step === 'email' ? 'Verify Your Email' : 'Enter Verification Code'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400">
            {step === 'email'
              ? `Enter your email address to ${actionLabel}.`
              : `Enter the verification code sent to ${email.trim().toLowerCase()}.`}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-3.5 p-3 rounded-xl bg-red-950/70 border border-red-800/80 text-xs sm:text-sm text-red-200"
          >
            {error}
          </div>
        )}

        {info && (
          <div className="mb-3.5 p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-xs sm:text-sm text-emerald-200">
            {info}
          </div>
        )}

        {step === 'email' ? (
          <form onSubmit={handleSendCode} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-200 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-zinc-800/80 border border-zinc-700 text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 min-h-[48px] bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              {submitting ? 'Sending Verification...' : 'Send Verification Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-200 mb-1.5">
                Email Verification Code
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\s+/g, ''))}
                  placeholder="Enter 6-digit code"
                  className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm font-mono tracking-widest rounded-xl bg-zinc-800/80 border border-zinc-700 text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 min-h-[48px] bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              {submitting ? 'Verifying...' : 'Verify & Continue'}
            </button>

            <div className="flex items-center justify-between text-xs text-zinc-400 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleResend()}
                className="font-medium text-zinc-200 hover:text-white underline"
              >
                Resend code
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setStep('email');
                  setCode('');
                  setError('');
                  setInfo('');
                }}
                className="font-medium text-zinc-400 hover:text-zinc-200 underline"
              >
                Change email
              </button>
            </div>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-zinc-800 text-center">
          <p className="inline-flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Email verification only · Protected by Supabase Auth &amp; RLS</span>
          </p>
        </div>
      </div>
    </div>
  );
}
