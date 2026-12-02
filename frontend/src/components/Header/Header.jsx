import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

export default function Header() {
  const { user, isAuthenticated, isStaff, signOut } = useAuth();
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
        {/* Only the shop sees the link; the API checks it again anyway. */}
        {isStaff && <Link to="/productos/nuevo">Nuevo producto</Link>}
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
