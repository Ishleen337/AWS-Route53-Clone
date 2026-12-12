"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getStoredToken, setStoredToken } from "@/lib/api";
import type { User } from "@/types/route53";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (payload: {
    account_id: string;
    username: string;
    password: string;
    role: "root" | "iam";
  }) => Promise<void>;
  register: (payload: {
    username: string;
    email: string;
    password: string;
    role: "root" | "iam";
  }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .me()
      .then((u) => setUser(u))
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(
    async (payload: {
      account_id: string;
      username: string;
      password: string;
      role: "root" | "iam";
    }) => {
      const res = await api.login(payload);
      setStoredToken(res.token);
      setUser(res.user);
    },
    []
  );

  const register = useCallback(
    async (payload: {
      username: string;
      email: string;
      password: string;
      role: "root" | "iam";
    }) => {
      const res = await api.register(payload);
      setStoredToken(res.token);
      setUser(res.user);
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // ignore if already expired
    }
    setStoredToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
