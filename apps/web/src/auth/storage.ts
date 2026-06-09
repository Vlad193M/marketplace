import type { UserDto } from '@marketplace/shared';

// Tiny persistence layer for the auth session. Kept separate from React so the
// axios interceptor (non-React) and AuthContext (React) share one source of
// truth in localStorage.

const TOKEN_KEY = 'marketplace.token';
const USER_KEY = 'marketplace.user';

export interface StoredSession {
  token: string;
  user: UserDto;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredSession(): StoredSession | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const rawUser = localStorage.getItem(USER_KEY);
  if (!token || !rawUser) return null;
  try {
    return { token, user: JSON.parse(rawUser) as UserDto };
  } catch {
    // Corrupted storage — treat as logged out.
    clearSession();
    return null;
  }
}

export function setSession(session: StoredSession): void {
  localStorage.setItem(TOKEN_KEY, session.token);
  localStorage.setItem(USER_KEY, JSON.stringify(session.user));
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
