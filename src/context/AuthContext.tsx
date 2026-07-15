import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL } from '@/src/config/api';
import type { User } from '../types';

const TOKEN_KEY = 'auth_token';
const USER_KEY  = 'auth_user';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]                   = useState<User | null>(null);
  const [token, setToken]                 = useState<string | null>(null);
  const [isLoading, setIsLoading]         = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError]                 = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [savedToken, savedUser] = await Promise.all([
          SecureStore.getItemAsync(TOKEN_KEY),
          SecureStore.getItemAsync(USER_KEY),
        ]);
        if (savedToken && savedUser) {
          setToken(savedToken);
          setUser(JSON.parse(savedUser));
        }
      } catch {
        // SecureStore unavailable (web) — start logged out
      } finally {
        setIsInitialized(true);
      }
    })();
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const text = await res.text();
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(text);
      } catch {
        setError(`Server error (${res.status}): ${text.substring(0, 120)}`);
        return false;
      }
      if (!res.ok) {
        setError((data.message as string) ?? 'Login failed. Please try again.');
        return false;
      }
      const { token: newToken, user: newUser } = data as { token: string; user: User };
      setToken(newToken);
      setUser(newUser);
      await SecureStore.setItemAsync(TOKEN_KEY, newToken);
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(newUser));
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(`Cannot connect to server: ${msg}`);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    if (token) {
      try {
        await fetch(`${API_BASE_URL}/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        });
      } catch {
        // best-effort — clear local state regardless
      }
    }
    setUser(null);
    setToken(null);
    setError(null);
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await SecureStore.deleteItemAsync(USER_KEY);
    } catch {}
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, isInitialized, error, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
