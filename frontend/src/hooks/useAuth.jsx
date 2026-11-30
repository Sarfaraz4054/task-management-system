import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as authService from "../services/authService";
import { setCsrfToken, setUnauthorizedHandler } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true while we check for an existing session

  const applySession = useCallback((session) => {
    setCsrfToken(session.csrf_token);
    setUser(session.user);
  }, []);

  const clearSession = useCallback(() => {
    setCsrfToken(null);
    setUser(null);
  }, []);

  // Persistent login: on every page load, ask the backend who we are.
  useEffect(() => {
    let active = true;
    setUnauthorizedHandler(clearSession);
    authService
      .me()
      .then((session) => active && applySession(session))
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [applySession, clearSession]);

  const login = useCallback(
    async (email, password) => applySession(await authService.login({ email, password })),
    [applySession]
  );

  const register = useCallback(
    async (data) => {
      await authService.register(data);
      applySession(await authService.login({ email: data.email, password: data.password }));
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
