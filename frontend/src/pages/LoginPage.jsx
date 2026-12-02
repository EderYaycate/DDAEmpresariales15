import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  // Controlled form: React owns the values, the DOM only displays them.
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { signIn, loading, error, expired, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Where the user wanted to go before being sent here.
  const target = location.state?.from ?? "/";

  if (isAuthenticated) {
    navigate(target, { replace: true });
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      await signIn(username.trim(), password);
      navigate(target, { replace: true });
    } catch {
      // The message is already in `error`; nothing else to do here.
    }
  };

  return (
    <section className="page page--narrow">
      <h1>Iniciar sesión</h1>

      <form className="form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Usuario</span>
          <input
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            required
          />
        </label>

        <label className="field">
          <span>Contraseña</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        {expired && !error && (
          <p className="alert alert--error">
            Tu sesión caducó. Vuelve a ingresar para continuar.
          </p>
        )}

        {error && <p className="alert alert--error">{error}</p>}

        <button className="btn btn--primary" type="submit" disabled={loading}>
          {loading ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </section>
  );
}
