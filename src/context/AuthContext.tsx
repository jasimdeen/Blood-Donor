import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import type { AdminProfile, BloodRequestRecord, ContactMessageRecord } from '../../shared/types.ts';
import { setAuthToken } from '../services/api.ts';
import { createAdminSocket } from '../services/socket.ts';

interface AuthContextValue {
  token: string | null;
  admin: AdminProfile | null;
  isAuthenticated: boolean;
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
    setAuthToken(null);
    setToken(null);
    setAdmin(null);
    setSocketConnected(false);
    setLiveRequests([]);
    setLiveMessageCount(0);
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
