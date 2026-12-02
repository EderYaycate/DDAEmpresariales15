import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

export default function Header() {
  const { user, isAuthenticated, signOut } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <header className="header">
      <Link to="/" className="brand">TecsupShop</Link>

      <nav className="nav">
        <Link to="/">Catálogo</Link>
        <Link to="/carrito">
          Carrito
          {/* The counter reads the SAME context the cart screen writes. */}
          {count > 0 && <span className="badge badge--count">{count}</span>}
        </Link>
        {isAuthenticated && <Link to="/mis-pedidos">Mis pedidos</Link>}
      </nav>

      <div className="session">
        {isAuthenticated ? (
          <>
            <span className="session__user">
              {user.first_name || user.username}
            </span>
            <button className="btn btn--ghost" onClick={handleSignOut}>Salir</button>
          </>
        ) : (
          <Link className="btn" to="/ingresar">Ingresar</Link>
        )}
      </div>
    </header>
  );
}
