import { isSupabaseConfigured, supabase } from './supabaseClient.ts';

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

export async function sendEmailVerificationOtp(email: string) {
  if (!supabase) {
    throw new Error('Supabase client is not configured');
  }

  const cleanEmail = email.trim().toLowerCase();
  const { error } = await supabase.auth.signInWithOtp({
    email: cleanEmail,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: window.location.href,
    },
  });

  if (error) {
    throw new Error(error.message || 'Could not send verification email.');
  }
}

export async function verifyEmailOtp(email: string, token: string) {
  if (!supabase) {
    throw new Error('Supabase client is not configured');
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanToken = token.trim();

  const { data, error } = await supabase.auth.verifyOtp({
    email: cleanEmail,
    token: cleanToken,
    type: 'email',
  });

  if (error || !data.session) {
    throw new Error(error?.message || 'Invalid or expired verification code.');
  }

  return data.user;
}
