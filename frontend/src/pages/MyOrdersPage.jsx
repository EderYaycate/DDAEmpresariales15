import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import { listMyOrders } from "../services/orderService";

const money = (value) => `S/ ${Number(value).toFixed(2)}`;

const formatDate = (iso) =>
  new Date(iso).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const location = useLocation();
  const justCreated = location.state?.justCreated;

  useEffect(() => {
    listMyOrders()
      .then(setOrders)
      .catch(() => setError("No se pudieron cargar tus pedidos."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="muted">Cargando pedidos…</p>;

  return (
    <section className="page">
      <h1>Mis pedidos</h1>

      {justCreated && (
        <p className="alert alert--ok">Pedido #{justCreated} creado correctamente.</p>
      )}
      {error && <p className="alert alert--error">{error}</p>}

      {orders.length === 0 ? (
        <p className="muted">Todavía no has hecho ningún pedido.</p>
      ) : (
        orders.map((order) => (
          <article className="order" key={order.id}>
            <header className="order__head">
              <strong>Pedido #{order.id}</strong>
              <span className={`badge badge--${order.status.toLowerCase()}`}>
                {order.status_display}
              </span>
              <span className="muted">{formatDate(order.created_at)}</span>
              <strong className="order__total">{money(order.total)}</strong>
            </header>
            <ul className="order__items">
              {order.items.map((line) => (
                <li key={line.id}>
                  {line.quantity} × {line.product.name}
                  <span className="muted"> · {money(line.unit_price)} c/u</span>
                  <strong> {money(line.subtotal)}</strong>
                </li>
              ))}
            </ul>
          </article>
        ))
      )}
    </section>
  );
}
