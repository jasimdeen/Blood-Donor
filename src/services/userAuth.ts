import { isSupabaseConfigured, supabase } from './supabaseClient.ts';

export const EMAIL_VERIFY_CHANNEL = 'uyirblood-email-verify';
export const EMAIL_VERIFY_STORAGE_KEY = 'uyirblood_email_verify_sync';

export interface VerifiedSessionSyncPayload {
  access_token: string;
  refresh_token: string;
  email: string;
  ts: number;
}

export async function hasAuthenticatedUser(): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return true;
  const { data } = await supabase.auth.getSession();
  if (!data.session?.user) return false;
  const { data: userData, error } = await supabase.auth.getUser();
  return !error && Boolean(userData.user);
}

export async function getCurrentUserEmail(): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.email ?? null;
}

export async function sendGmailConfirmationLink(email: string): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase client is not configured');
  }

  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Enter a valid Gmail or email address.');
  }

  const redirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}${window.location.search}`
      : undefined;

  const { error } = await supabase.auth.signInWithOtp({
    email: cleanEmail,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: redirectTo,
    },
  });

  if (error) {
    const msg = error.message || '';
    if (
      msg.toLowerCase().includes('rate limit') ||
      msg.toLowerCase().includes('security purposes') ||
      msg.toLowerCase().includes('60 seconds')
    ) {
      throw new Error(
        'A confirmation email was sent recently. Please check your Gmail Inbox & Spam folder, or wait 60 seconds and try again.'
      );
    }
    throw new Error(msg || 'Could not send confirmation link to Gmail.');
  }
}

export function broadcastVerifiedEmailSession(payload: VerifiedSessionSyncPayload): void {
  if (typeof window === 'undefined') return;
  try {
    if ('BroadcastChannel' in window) {
      const channel = new BroadcastChannel(EMAIL_VERIFY_CHANNEL);
      channel.postMessage(payload);
      channel.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
  try {
    window.localStorage.setItem(EMAIL_VERIFY_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors
  }
}
