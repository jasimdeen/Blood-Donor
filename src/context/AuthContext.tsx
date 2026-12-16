import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import type { AdminProfile, BloodRequestRecord, ContactMessageRecord } from '../../shared/types.ts';
import { setAuthToken } from '../services/api.ts';
import { createAdminSocket } from '../services/socket.ts';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient.ts';
import { mapDbRequestRow } from '../services/supabaseApi.ts';

interface AuthContextValue {
  token: string | null;
  admin: AdminProfile | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  socketConnected: boolean;
  liveRequests: BloodRequestRecord[];
  liveMessageCount: number;
  setSession: (token: string, admin: AdminProfile) => void;
  updateAdmin: (admin: AdminProfile, newToken?: string) => void;
  logout: () => void;
  dismissLiveRequest: (id: string) => void;
  clearLiveMessageCount: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [socketConnected, setSocketConnected] = useState(false);
  const [liveRequests, setLiveRequests] = useState<BloodRequestRecord[]>([]);
  const [liveMessageCount, setLiveMessageCount] = useState(0);
  const socketRef = useRef<Socket | null>(null);

  const setSession = useCallback((nextToken: string, nextAdmin: AdminProfile) => {
    setAuthToken(nextToken);
    setToken(nextToken);
    setAdmin(nextAdmin);
  }, []);

  const updateAdmin = useCallback((nextAdmin: AdminProfile, nextToken?: string) => {
    setAdmin(nextAdmin);
    if (nextToken) {
      setAuthToken(nextToken);
      setToken(nextToken);
    }
  }, []);

  const logout = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    if (isSupabaseConfigured && supabase) {
      void supabase.auth.signOut();
    }
    setAuthToken(null);
    setToken(null);
    setAdmin(null);
    setSocketConnected(false);
    setLiveRequests([]);
    setLiveMessageCount(0);
  }, []);

  // Restore active Supabase admin session on reload when configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }
    let active = true;

    const extractAdminProfile = (user: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    }): AdminProfile => ({
      _id: user.id,
      name:
        typeof user.user_metadata?.name === 'string' && user.user_metadata.name.trim()
          ? user.user_metadata.name
          : 'Regional Coordinator',
      email: user.email || '',
      role: 'admin',
    });

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const session = data.session;
        const user = session?.user;
        if (session && user && user.app_metadata?.role === 'admin') {
          setAuthToken(session.access_token);
          setToken(session.access_token);
          setAdmin(extractAdminProfile(user));
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session?.user || session.user.app_metadata?.role !== 'admin') {
        setAuthToken(null);
        setToken(null);
        setAdmin(null);
      } else {
        setAuthToken(session.access_token);
        setToken(session.access_token);
        setAdmin(extractAdminProfile(session.user));
      }
      setAuthLoading(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const dismissLiveRequest = useCallback((id: string) => {
    setLiveRequests((prev) => prev.filter((r) => r._id !== id));
  }, []);

  const clearLiveMessageCount = useCallback(() => {
    setLiveMessageCount(0);
  }, []);

  useEffect(() => {
    if (!token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocketConnected(false);
      return;
    }

    if (isSupabaseConfigured && supabase) {
      const client = supabase;
      const channel = client
        .channel('uyirblood-admin-alerts')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'blood_requests' },
          (payload) => {
            const incoming = mapDbRequestRow(payload.new as Parameters<typeof mapDbRequestRow>[0]);
            setLiveRequests((prev) => {
              if (prev.some((r) => r._id === incoming._id)) return prev;
              return [incoming, ...prev].slice(0, 5);
            });
          }
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'contact_messages' },
          () => {
            setLiveMessageCount((prev) => prev + 1);
          }
        )
        .subscribe((status) => {
          setSocketConnected(status === 'SUBSCRIBED');
        });

      return () => {
        void client.removeChannel(channel);
        setSocketConnected(false);
      };
    }

    const socket = createAdminSocket(token);
    socketRef.current = socket;

    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));

    // Idempotent handler prevents duplicates on reconnect
    socket.on('request:created', (incoming: BloodRequestRecord) => {
      setLiveRequests((prev) => {
        if (prev.some((r) => r._id === incoming._id)) return prev;
        return [incoming, ...prev].slice(0, 5);
      });
    });

    socket.on('message:created', (_incoming: ContactMessageRecord) => {
      setLiveMessageCount((prev) => prev + 1);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setSocketConnected(false);
    };
  }, [token]);

  return (
    <AuthContext.Provider
      value={{
        token,
        admin,
        isAuthenticated: Boolean(token && admin),
        authLoading,
        socketConnected,
        liveRequests,
        liveMessageCount,
        setSession,
        updateAdmin,
        logout,
        dismissLiveRequest,
        clearLiveMessageCount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
