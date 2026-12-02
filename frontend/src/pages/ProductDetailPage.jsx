import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { useCart } from "../context/CartContext";
import { getProduct } from "../services/productService";

const money = (value) => `S/ ${Number(value).toFixed(2)}`;

export default function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const { addItem } = useCart();

  useEffect(() => {
    getProduct(id).then(setProduct).catch(() => setProduct(null));
  }, [id]);

  if (!product) return <p className="muted">Cargando producto…</p>;

  const outOfStock = product.stock === 0;

  const handleAdd = () => {
    addItem(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <section className="page detail">
      <h1>{product.name}</h1>
      <p className="muted">{product.category?.name}</p>
      <p>{product.description || "Sin descripción."}</p>

      <p className="detail__price">{money(product.price)}</p>
      <p className={outOfStock ? "alert alert--error" : "muted"}>
        {outOfStock ? "Sin existencias" : `Existencias: ${product.stock}`}
      </p>

      {!outOfStock && (
        <div className="detail__actions">
          <input
            className="qty"
            type="number"
            min="1"
            max={product.stock}
            value={quantity}
            onChange={(event) => setQuantity(Number(event.target.value))}
          />
          <button className="btn btn--primary" onClick={handleAdd}>
            Agregar al carrito
          </button>
          {added && <span className="alert alert--ok">Agregado</span>}
        </div>
      )}
    </section>
  );
}
