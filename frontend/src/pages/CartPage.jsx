import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { createOrder } from "../services/orderService";

const money = (value) => `S/ ${Number(value).toFixed(2)}`;

export default function CartPage() {
  const { items, provisionalTotal, updateQuantity, removeItem, clear } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      navigate("/ingresar", { state: { from: "/carrito" } });
      return;
    }
    setSending(true);
    setError("");
    try {
      const order = await createOrder(items);
      clear();
      navigate("/mis-pedidos", { state: { justCreated: order.id } });
    } catch (err) {
      // This is where the "last unit" case shows up for the user.
      setError(err.response?.data?.detail ?? "No se pudo crear el pedido.");
    } finally {
      setSending(false);
    }
  };

  if (items.length === 0) {
    return (
      <section className="page">
        <h1>Carrito</h1>
        <p className="muted">Tu carrito está vacío.</p>
        <Link className="btn" to="/">Ir al catálogo</Link>
      </section>
    );
  }

  return (
    <section className="page">
      <h1>Carrito</h1>

      <table className="table">
        <thead>
          <tr>
            <th>Producto</th>
            <th>Precio</th>
            <th>Cantidad</th>
            <th>Subtotal</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((line) => (
            <tr key={line.product.id}>
              <td>{line.product.name}</td>
              <td>{money(line.product.price)}</td>
              <td>
                <input
                  className="qty"
                  type="number"
                  min="1"
                  value={line.quantity}
                  onChange={(event) =>
                    updateQuantity(line.product.id, Number(event.target.value))
                  }
                />
              </td>
              <td>{money(Number(line.product.price) * line.quantity)}</td>
              <td>
                <button className="btn btn--ghost" onClick={() => removeItem(line.product.id)}>
                  Quitar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="cart-total">
        <strong>Total provisional: {money(provisionalTotal)}</strong>
        <p className="muted">
          Este total es provisional: el importe definitivo lo calcula el servidor
          al confirmar el pedido, con los precios y las existencias de ese momento.
        </p>
      </div>

      {error && <p className="alert alert--error">{error}</p>}

      <button className="btn btn--primary" onClick={handleCheckout} disabled={sending}>
        {sending ? "Confirmando…" : "Confirmar pedido"}
      </button>
    </section>
  );
}
