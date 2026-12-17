import { useCallback, useMemo, useState, type ReactNode } from "react";
import { setApiActor, signIn as apiSignIn } from "@/api/mock";
import { SESSION_KEY as KEY, SessionContext, type SessionUser, type SessionValue } from "./session";

const ROLES = ["owner", "admin", "dispatcher", "support", "finance"];

function load(): SessionUser | null {
  try {
    const raw = localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY);
    const u = raw ? (JSON.parse(raw) as SessionUser) : null;
    if (!u || !ROLES.includes(u.role)) return null;
    setApiActor(u); // the fake API records who made each change
    return u;
  } catch {
    return null;
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(load);

  const signIn = useCallback(async (email: string, remember: boolean) => {
    const u = await apiSignIn(email);
    (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(u));
    setUser(u);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
    setUser(null);
  }, []);

  const value = useMemo<SessionValue>(() => ({ user, signIn, signOut }), [user, signIn, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
