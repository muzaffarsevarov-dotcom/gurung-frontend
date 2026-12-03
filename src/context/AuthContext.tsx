"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, onUnauthorized, tokenStore } from "@/lib/api";
import type { LoginPayload, SignupPayload, User } from "@/types";

export type AuthStatus = "loading" | "authenticated" | "guest";

interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  isAdmin: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  signup: (payload: SignupPayload) => Promise<User>;
  logout: () => Promise<void>;
  /** Re-reads /auth/me, e.g. after counts change. */
  refreshUser: () => Promise<void>;
  /** Replaces the cached user after a profile update. */
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  const loadCurrentUser = useCallback(async (signal?: AbortSignal) => {
    if (!tokenStore.get()) {
      setUserState(null);
      setStatus("guest");
      return;
    }
    try {
      const me = await api.auth.me(signal);
      setUserState(me);
      setStatus("authenticated");
    } catch {
      if (signal?.aborted) return;
      // A 401 has already cleared the token in the client. For network errors we keep the token,
      // show the app as signed out, and the next load tries again.
      setUserState(null);
      setStatus("guest");
    }
  }, []);

  // Restore the session on first load.
  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => loadCurrentUser(controller.signal));
    return () => controller.abort();
  }, [loadCurrentUser]);

  // Sign out everywhere when the API says the token is no longer valid, or another tab logs out.
  useEffect(() => {
    const stopUnauthorized = onUnauthorized(() => {
      setUserState(null);
      setStatus("guest");
    });
    const onStorage = (event: StorageEvent) => {
      if (event.key === "gurung.auth.token") void loadCurrentUser();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      stopUnauthorized();
      window.removeEventListener("storage", onStorage);
    };
  }, [loadCurrentUser]);

  const login = useCallback(async (payload: LoginPayload) => {
    const response = await api.auth.login(payload);
    setUserState(response.user);
    setStatus("authenticated");
    return response.user;
  }, []);

  const signup = useCallback(async (payload: SignupPayload) => {
    const response = await api.auth.signup(payload);
    setUserState(response.user);
    setStatus("authenticated");
    return response.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      setUserState(null);
      setStatus("guest");
    }
  }, []);

  const refreshUser = useCallback(() => loadCurrentUser(), [loadCurrentUser]);

  const setUser = useCallback((next: User) => {
    setUserState(next);
    setStatus("authenticated");
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAdmin: user?.role === "admin",
      login,
      signup,
      logout,
      refreshUser,
      setUser,
    }),
    [user, status, login, signup, logout, refreshUser, setUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>.");
  return context;
}
