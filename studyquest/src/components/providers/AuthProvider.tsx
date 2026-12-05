"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { AuthUser } from "@/lib/types";
import { ensureDemoAccount, getCurrentUser, signIn, signOut, signUp, type SignUpInput } from "@/lib/data";

interface AuthApi {
  user: AuthUser | null;
  /** true enquanto a sessão ainda está sendo verificada. */
  checking: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: SignUpInput) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthApi | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      await ensureDemoAccount();
      const u = await getCurrentUser();
      if (alive) {
        setUser(u);
        setChecking(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setUser(await signIn(email, password));
  }, []);

  const register = useCallback(async (input: SignUpInput) => {
    setUser(await signUp(input));
  }, []);

  const logout = useCallback(async () => {
    await signOut();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, checking, login, register, logout }), [user, checking, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  return ctx;
}
