import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { AuthResponse, LoginInput, RegisterInput, UserDto } from '@marketplace/shared';
import { apiClient } from '../api/client';
import { getStoredSession, setSession, clearSession } from './storage';

interface AuthContextValue {
  user: UserDto | null;
  isAuthenticated: boolean;
  isSeller: boolean;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Restore the session synchronously on first render so a refresh stays logged
  // in and ProtectedRoute doesn't flash the login page.
  const [user, setUser] = useState<UserDto | null>(() => getStoredSession()?.user ?? null);

  const applySession = useCallback((session: AuthResponse) => {
    setSession(session);
    setUser(session.user);
  }, []);

  const login = useCallback(
    async (input: LoginInput) => {
      const { data } = await apiClient.post<AuthResponse>('/auth/login', input);
      applySession(data);
    },
    [applySession],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const { data } = await apiClient.post<AuthResponse>('/auth/register', input);
      applySession(data);
    },
    [applySession],
  );

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isSeller: user?.role === 'SELLER',
      login,
      register,
      logout,
    }),
    [user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Access the auth session. Throws if used outside <AuthProvider>. */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
