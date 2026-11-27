"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { USERS } from "@/lib/mock";
import { User } from "@/lib/types";

interface AuthContextValue {
  currentUser: User | null;
  /** true cuando ya se intentó restaurar la sesión guardada (evita redirigir a /login antes de tiempo) */
  ready: boolean;
  login: (email: string, password: string) => boolean;
  logout: () => void;
}

const SESSION_KEY = "moovex-demo-session";

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  // La sesión se guarda por pestaña, así recargar (o abrir el panel dentro de /demo) no pide login otra vez.
  useEffect(() => {
    try {
      const id = window.sessionStorage.getItem(SESSION_KEY);
      const user = id ? USERS.find((u) => u.id === id) : undefined;
      if (user) setCurrentUser(user);
    } catch {
      // sin sessionStorage: se pide login como siempre
    }
    setReady(true);
  }, []);

  function login(email: string, password: string): boolean {
    const user = USERS.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!user) return false;
    setCurrentUser(user);
    try {
      window.sessionStorage.setItem(SESSION_KEY, user.id);
    } catch {}
    return true;
  }

  function logout() {
    setCurrentUser(null);
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {}
  }

  return (
    <AuthContext.Provider value={{ currentUser, ready, login, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
