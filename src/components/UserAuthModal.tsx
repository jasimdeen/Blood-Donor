import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, Mail, ShieldCheck, X } from 'lucide-react';
import { supabase } from '../services/supabaseClient.ts';
import {
  EMAIL_VERIFY_CHANNEL,
  EMAIL_VERIFY_STORAGE_KEY,
  sendGmailConfirmationLink,
  type VerifiedSessionSyncPayload,
} from '../services/userAuth.ts';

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
  const [step, setStep] = useState<'email' | 'sent'>('email');
  const [email, setEmail] = useState(defaultEmail);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const completedRef = useRef(false);
  const sentAtRef = useRef<number>(0);

  const completeOnce = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onAuthenticated();
  }, [onAuthenticated]);

  const applySyncedSession = useCallback(
    async (payload: VerifiedSessionSyncPayload | null | undefined) => {
      if (!payload || !payload.access_token || !payload.refresh_token || !supabase) return;
      if (sentAtRef.current && payload.ts < sentAtRef.current - 5000) return;

      const expectedEmail = email.trim().toLowerCase();
      if (expectedEmail && payload.email && payload.email.toLowerCase() !== expectedEmail) return;

      try {
        window.localStorage.removeItem(EMAIL_VERIFY_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }

      const { data, error: sessionErr } = await supabase.auth.setSession({
        access_token: payload.access_token,
        refresh_token: payload.refresh_token,
      });

      if (!sessionErr && data.session?.user) {
        completeOnce();
      }
    },
    [completeOnce, email]
  );

  // Listen for same-tab auth completion and cross-tab Gmail confirmation completion
  useEffect(() => {
    if (!isOpen || !supabase) return;
    completedRef.current = false;

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user && session.user.app_metadata?.role !== 'admin') {
        completeOnce();
      }
    });

    let channel: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        channel = new BroadcastChannel(EMAIL_VERIFY_CHANNEL);
        channel.onmessage = (event) => {
          void applySyncedSession(event.data as VerifiedSessionSyncPayload);
        };
      } catch {
        channel = null;
      }
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== EMAIL_VERIFY_STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue) as VerifiedSessionSyncPayload;
        void applySyncedSession(parsed);
      } catch {
        // Ignore malformed payloads
      }
    };

    window.addEventListener('storage', handleStorage);

    return () => {
      listener.subscription.unsubscribe();
      if (channel) channel.close();
      window.removeEventListener('storage', handleStorage);
    };
  }, [isOpen, completeOnce, applySyncedSession]);

  if (!isOpen) return null;

  async function handleSendConfirmation(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid Gmail or email address.');
      return;
    }

    setSubmitting(true);
    try {
      sentAtRef.current = Date.now();
      await sendGmailConfirmationLink(cleanEmail);
      setStep('sent');
      setInfo(
        `Confirmation link sent to ${cleanEmail}. Open Gmail and click the confirmation link to verify and log in.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send confirmation email.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      sentAtRef.current = Date.now();
      await sendGmailConfirmationLink(email);
      setInfo(`A new confirmation email has been sent to ${email.trim().toLowerCase()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resend confirmation email right now.');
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
            {step === 'email' ? 'Verify Your Gmail' : 'Check Your Gmail'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400">
            {step === 'email'
              ? `Enter your Gmail address to ${actionLabel}. We will send a one-click confirmation link to your inbox.`
              : `Only after you click the confirmation link inside ${email.trim().toLowerCase()} will you be logged in.`}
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
          <div className="mb-3.5 p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-xs sm:text-sm text-emerald-200 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{info}</span>
          </div>
        )}

        {step === 'email' ? (
          <form onSubmit={handleSendConfirmation} className="space-y-4">
            <div>
              <label
                htmlFor="user-verify-email"
                className="block text-xs font-medium text-zinc-200 mb-1.5"
              >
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

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 min-h-[48px] bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              {submitting ? 'Sending Confirmation...' : 'Send Confirmation to Gmail'}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-zinc-800/70 border border-zinc-700/80 space-y-2">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
                <Loader2 className="w-4 h-4 text-emerald-400 animate-spin shrink-0" />
                <span>Waiting for your confirmation in Gmail...</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Open your Gmail inbox (check <strong className="text-zinc-200">Spam</strong> or{' '}
                <strong className="text-zinc-200">Promotions</strong> if not in Primary) and tap{' '}
                <strong className="text-zinc-200">Confirm your mail / Log In</strong>. No OTP code
                is required.
              </p>
            </div>

            <a
              href="https://mail.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 min-h-[48px] bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <span>Open Gmail Inbox</span>
              <ExternalLink className="w-4 h-4" />
            </a>

            <div className="flex items-center justify-between text-xs text-zinc-400 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleResend()}
                className="font-medium text-zinc-200 hover:text-white underline"
              >
                Resend email
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setStep('email');
                  setError('');
                  setInfo('');
                }}
                className="font-medium text-zinc-400 hover:text-zinc-200 underline"
              >
                Change email
              </button>
            </div>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-zinc-800 text-center">
          <p className="inline-flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Gmail confirmation link only · Protected by Supabase Auth &amp; RLS</span>
          </p>
        </div>
      </div>
    </div>
  );
}
