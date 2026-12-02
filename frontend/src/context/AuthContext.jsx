// Where the identity lives: ONE place, shared by every screen.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { TOKEN_KEY } from "../services/apiClient";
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

  useEffect(() => {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  }, [user]);

  const signIn = useCallback(async (username, password) => {
    setLoading(true);
    setError("");
    try {
      const data = await authService.login(username, password);
      localStorage.setItem(TOKEN_KEY, data.token);
      setUser(data.user);
      return data.user;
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
      // session open in the browser would be worse.
    }
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(user), loading, error, signIn, signOut }),
    [user, loading, error, signIn, signOut]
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
