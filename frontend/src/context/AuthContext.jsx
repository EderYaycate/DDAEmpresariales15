// Where the identity lives: ONE place, shared by every screen.
//
// Week 15: this file no longer touches the tokens. It knows WHO is logged in;
// the api client knows WHAT the token is. That split is why the expiry logic
// could be written once, in the interceptor, instead of on every screen.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { setSessionExpiredHandler } from "../services/apiClient";
import * as authService from "../services/authService";

const USER_KEY = "tecsupshop.user";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Read from localStorage on the FIRST render, not in an effect: otherwise
  // the app would flash as logged out on every reload.
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  }, [user]);

  // If the stored user is there but the session is not, the two had drifted
  // apart (the tokens were cleared or expired while the tab was closed).
  useEffect(() => {
    if (user && !authService.hasSession()) {
      setUser(null);
    }
  }, [user]);

  // The interceptor calls this when refreshing failed. The provider is the
  // one that can clear the user; the api client only clears the tokens.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null);
      setExpired(true);
    });
  }, []);

  const signIn = useCallback(async (username, password) => {
    setLoading(true);
    setError("");
    setExpired(false);
    try {
      const signedIn = await authService.login(username, password);
      setUser(signedIn);
      return signedIn;
    } catch (err) {
      const detail =
        err.response?.data?.detail ??
        err.response?.data?.non_field_errors?.[0] ??
        "No se pudo iniciar sesión. Revisa tus datos.";
      setError(detail);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // If the server is unreachable we still log out locally: leaving the
      // session open in the browser would be worse. logout() clears the
      // tokens in its finally block either way.
    }
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isStaff: Boolean(user?.is_staff),
      loading,
      error,
      expired,
      signIn,
      signOut,
    }),
    [user, loading, error, expired, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe usarse dentro de <AuthProvider>.");
  }
  return context;
}
