import {
  isSupabaseConfigured,
  supabase,
  supabasePublishableKey,
  supabaseUrl,
} from './supabaseClient.ts';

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

export async function verifyEmailWithTick(email: string, confirmed: boolean) {
  if (!supabase || !supabaseUrl || !supabasePublishableKey) {
    throw new Error('Supabase client is not configured');
  }

  const cleanEmail = email.trim().toLowerCase();
  const res = await fetch(`${supabaseUrl}/functions/v1/user-auth`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: supabasePublishableKey,
    },
    body: JSON.stringify({
      mode: 'email_tick',
      email: cleanEmail,
      confirmed,
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    tokenHash?: string;
    email?: string;
    error?: string;
  };

  if (!res.ok || !payload.tokenHash) {
    throw new Error(payload.error || 'Could not verify email.');
  }

  const { data, error } = await supabase.auth.verifyOtp({
    token_hash: payload.tokenHash,
    type: 'magiclink',
  });

  if (error || !data.session) {
    throw new Error(error?.message || 'Unable to verify email right now.');
  }

  return data.user;
}
