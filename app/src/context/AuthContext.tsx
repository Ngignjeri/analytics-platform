import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, type AppUser } from "@/api/client";
import { secureStorage } from "@/lib/storage";

type AuthState = {
  token: string | null;
  user: AppUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
};

const TOKEN_KEY = "analytics.token";
const USER_KEY = "analytics.user";

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [storedToken, storedUser] = await Promise.all([
        secureStorage.getItem(TOKEN_KEY),
        secureStorage.getItem(USER_KEY),
      ]);
      if (storedToken) {
        setToken(storedToken);
        if (storedUser) {
          try { setUser(JSON.parse(storedUser)); } catch { /* ignore */ }
        }
        try {
          const me = await api.auth.me(storedToken);
          setUser(me.user);
          await secureStorage.setItem(USER_KEY, JSON.stringify(me.user));
        } catch {
          await secureStorage.removeItem(TOKEN_KEY);
          await secureStorage.removeItem(USER_KEY);
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.auth.login({ email, password });
    await secureStorage.setItem(TOKEN_KEY, res.token);
    await secureStorage.setItem(USER_KEY, JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
  }, []);

  const register = useCallback(async (email: string, password: string, displayName?: string) => {
    const res = await api.auth.register({ email, password, displayName });
    await secureStorage.setItem(TOKEN_KEY, res.token);
    await secureStorage.setItem(USER_KEY, JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
  }, []);

  const logout = useCallback(async () => {
    const t = token;
    setToken(null);
    setUser(null);
    await secureStorage.removeItem(TOKEN_KEY);
    await secureStorage.removeItem(USER_KEY);
    if (t) {
      try { await api.auth.logout(t); } catch { /* best effort */ }
    }
  }, [token]);

  const value = useMemo<AuthState>(
    () => ({ token, user, loading, login, register, logout }),
    [token, user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
