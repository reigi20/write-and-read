/**
 * FILE: context/AuthContext.tsx - "who is logged in", available to every component through useAuth().
 * A context avoids passing `user` down through every component as a prop.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, tokenStore } from "../api/client";
import type { AuthResponse, User } from "../api/types";

export interface RegisterFields {
  username: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  /** True while a stored token is being checked at page load. */
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (fields: RegisterFields) => Promise<User>;
  logout: () => void;
  setUser: (user: User) => void;
}

// null until the Provider exists: lets useAuth() detect that it was used outside <AuthProvider>.
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  // Start as "loading" only if a token exists, because we must ask the backend whether it is still valid.
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  // Restore the session from a stored token when the page loads.
  useEffect(() => {
    if (!tokenStore.get()) return;
    api
      .get<{ user: User }>("/auth/me")
      .then((data) => setUser(data.user))
      // An expired or wrong token is simply removed: the user ends up logged out.
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  // Shared by login and register: save the token (so refresh keeps the session) and set the user in memory.
  const finish = useCallback((data: AuthResponse) => {
    tokenStore.set(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(
    (email: string, password: string) =>
      api.post<AuthResponse>("/auth/login", { email, password }).then(finish),
    [finish],
  );
  const register = useCallback(
    (fields: RegisterFields) =>
      api.post<AuthResponse>("/auth/register", fields).then(finish),
    [finish],
  );
  // Logout is local: the JWT is stateless, so there is nothing to tell the server; we just forget the token.
  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  // useCallback / useMemo keep the same function and object between renders, so components
  // that use the context don't re-render without a reason.
  const value = useMemo(
    () => ({ user, loading, login, register, logout, setUser }),
    [user, loading, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Custom hook: components call useAuth() instead of useContext(AuthContext), and get a clear error if misused.
export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
};
