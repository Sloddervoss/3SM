"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { apiFetch } from "@/lib/api";

interface AuthCtx {
  token: string | null;
  user: { username: string; id: string } | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const Ctx = createContext<AuthCtx>({} as AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken]   = useState<string | null>(null);
  const [user,  setUser]    = useState<AuthCtx["user"]>(null);
  const router   = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const t = localStorage.getItem("3sm_token");
    if (t) {
      setToken(t);
      apiFetch<{ id: string; username: string }>("/auth/me", {}, t)
        .then(setUser)
        .catch(() => { localStorage.removeItem("3sm_token"); setToken(null); });
    }
  }, []);

  useEffect(() => {
    if (!token && pathname !== "/admin/login") router.replace("/admin/login");
  }, [token, pathname]);

  async function login(username: string, password: string) {
    const res = await apiFetch<{ access_token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
    localStorage.setItem("3sm_token", res.access_token);
    setToken(res.access_token);
    const me = await apiFetch<{ id: string; username: string }>("/auth/me", {}, res.access_token);
    setUser(me);
    router.replace("/admin");
  }

  function logout() {
    localStorage.removeItem("3sm_token");
    setToken(null);
    setUser(null);
    router.replace("/admin/login");
  }

  return <Ctx.Provider value={{ token, user, login, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() { return useContext(Ctx); }
