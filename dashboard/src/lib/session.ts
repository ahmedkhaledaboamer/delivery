import { createContext, useContext } from "react";
import type { SessionUser } from "@/api/types";

export type { SessionUser };

/** Front-end only session (no backend yet): any password signs in; team emails get their role. */
export type SessionValue = {
  user: SessionUser | null;
  signIn: (email: string, remember: boolean) => Promise<void>;
  signOut: () => void;
};

export const SessionContext = createContext<SessionValue | null>(null);

/** Where the signed-in user is kept: localStorage ("remember me") or sessionStorage. */
export const SESSION_KEY = "apex.session";

/** True when a session was saved, without parsing it (used to start loading data before the first render). */
export function hasSavedSession(): boolean {
  try {
    return !!(localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY));
  } catch {
    return false;
  }
}

export function useSession(): SessionValue {
  const v = useContext(SessionContext);
  if (!v) throw new Error("useSession must be used inside <SessionProvider>");
  return v;
}
