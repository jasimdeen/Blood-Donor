import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Mail, ShieldCheck, X } from 'lucide-react';
import { supabase } from '../services/supabaseClient.ts';
import { verifyEmailWithTick } from '../services/userAuth.ts';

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
  const [email, setEmail] = useState(defaultEmail);
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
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

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid Gmail or email address.');
      return;
    }

    if (!confirmed) {
      setError('Please tick the confirmation box to verify your email.');
      return;
    }

    setSubmitting(true);
    try {
      await verifyEmailWithTick(cleanEmail, true);
      completeOnce();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify email.');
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
            Verify Your Email
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400">
            Enter your Gmail / email address and tick below to {actionLabel}. No OTP code required.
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

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label htmlFor="user-verify-email" className="block text-xs font-medium text-zinc-200 mb-1.5">
              Gmail / Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="user-verify-email"
                type="email"
                required
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-zinc-800/80 border border-zinc-700 text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-xl bg-zinc-800/60 border border-zinc-700/80 hover:border-zinc-500 cursor-pointer select-none transition-colors">
            <span className="relative flex items-center justify-center mt-0.5 shrink-0">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="peer sr-only"
              />
              <span
                className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                  confirmed
                    ? 'bg-emerald-600 border-emerald-500 text-white'
                    : 'bg-zinc-900 border-zinc-600 text-transparent'
                }`}
              >
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            </span>
            <span className="text-xs sm:text-sm text-zinc-200 leading-snug">
              I confirm this email address is mine and verify my Gmail instantly without an OTP code.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 min-h-[48px] bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors"
          >
            {submitting ? 'Verifying...' : 'Verify & Continue'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-zinc-800 text-center">
          <p className="inline-flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Instant Gmail confirmation · Protected by Supabase Auth &amp; RLS</span>
          </p>
        </div>
      </div>
    </div>
  );
}
