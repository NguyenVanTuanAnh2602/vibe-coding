'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { LoginInput } from '@media-booking/shared';
import {
  apiRequest,
  onAuthSessionExpired,
  performSilentRefresh,
  setAccessToken,
} from '@/lib/api-client';

export interface AuthUser {
  id: string;
  email: string;
  phone: string | null;
  fullName: string;
  avatarUrl: string | null;
  role: 'ADMIN';
  status: 'ACTIVE' | 'SUSPENDED';
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isHydrating: boolean;
  login: (input: LoginInput) => Promise<AuthUser>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);

  const hydrate = useCallback(async () => {
    setIsHydrating(true);
    try {
      const token = await performSilentRefresh();
      if (!token) {
        setUser(null);
        return;
      }
      const profile = await apiRequest<AuthUser>('/users/me', { auth: true });
      setUser(profile);
    } catch {
      setUser(null);
    } finally {
      setIsHydrating(false);
    }
  }, []);

  useEffect(() => {
    void hydrate();
    const unsubscribe = onAuthSessionExpired(() => {
      setUser(null);
    });
    return unsubscribe;
  }, [hydrate]);

  const login = useCallback(async (input: LoginInput): Promise<AuthUser> => {
    const res = await apiRequest<{
      user: AuthUser;
      accessToken: string;
      expiresInSeconds: number;
    }>('/auth/login', {
      method: 'POST',
      body: input,
    });
    setAccessToken(res.accessToken);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST', auth: true });
    } catch {
      // Ignore network errors when clearing local session
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const logoutAll = useCallback(async () => {
    try {
      await apiRequest('/auth/logout-all', { method: 'POST', auth: true });
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const profile = await apiRequest<AuthUser>('/users/me', { auth: true });
    setUser(profile);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isHydrating, login, logout, logoutAll, refreshProfile }),
    [user, isHydrating, login, logout, logoutAll, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
