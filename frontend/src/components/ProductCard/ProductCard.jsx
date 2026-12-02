import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

const money = (value) =>
  new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(Number(value));

export default function ProductCard({ product, onDelete }) {
  // The card does not keep a cart of its own: it writes into the shared one.
  const { addItem } = useCart();
  // Editing and deleting belong to the shop. Hiding them is tidiness: the
  // permission that stops a customer is IsStaffOrReadOnly in the API.
  const { isStaff } = useAuth();
  const outOfStock = product.stock === 0;

  return (
    <article className="card">
      <div className="card__image">
        {product.image ? <img src={product.image} alt={product.name} /> : <span>Sin imagen</span>}
      </div>
      <div className="card__body">
        <span className="badge">{product.category?.name ?? "Sin categoría"}</span>
        <h3>
          <Link to={`/productos/${product.id}`}>{product.name}</Link>
        </h3>
        <p className="card__desc">{product.description}</p>
        <div className="card__row">
          <strong className="price">{money(product.price)}</strong>
          <span className={outOfStock ? "stock stock--out" : "stock"}>
            {outOfStock ? "Agotado" : `${product.stock} en stock`}
          </span>
        </div>
        <div className="card__actions">
          <button
            className="btn btn--primary"
            type="button"
            disabled={outOfStock}
            onClick={() => addItem(product, 1)}
          >
            Agregar
          </button>
          {isStaff && (
            <>
              <Link className="btn btn--ghost" to={`/productos/${product.id}/editar`}>Editar</Link>
              <button className="btn btn--danger" type="button" onClick={() => onDelete(product)}>
                Eliminar
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
