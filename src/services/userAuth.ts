import { isSupabaseConfigured, supabase, supabasePublishableKey, supabaseUrl } from './supabaseClient.ts';

export interface RegisterUserInput {
  fullName: string;
  email: string;
  mobile: string;
  password: string;
  acceptedTerms: boolean;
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

export async function registerUserWithSupabase(input: RegisterUserInput) {
  if (!supabase) {
    throw new Error('Supabase client is not configured');
  }

  const res = await fetch(`${supabaseUrl}/functions/v1/user-auth`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: supabasePublishableKey,
    },
    body: JSON.stringify(input),
  });

  const json = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(json.error || 'Could not create account. Please try again.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email.trim().toLowerCase(),
    password: input.password,
  });

  if (error || !data.session) {
    throw new Error(error?.message || 'Account created. Please sign in to continue.');
  }

  return data.user;
}

export async function signInUserWithSupabase(email: string, password: string) {
  if (!supabase) {
    throw new Error('Supabase client is not configured');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error || !data.session) {
    throw new Error('Invalid email or password.');
  }

  return data.user;
}
