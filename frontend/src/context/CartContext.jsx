// The cart lives HERE and nowhere else.
//
// Why a context and not state inside CatalogPage: the catalog adds, the header
// counts and the cart screen edits. If each one kept its own copy they would
// drift apart the moment the user navigates. One source, three readers.
//
// Why localStorage: a cart that empties when the user refreshes the page is a
// cart the user stops trusting. It is not sent to the server because an
// unconfirmed cart is not an order yet.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const CART_KEY = "tecsupshop.cart";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((product, quantity = 1) => {
    setItems((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      if (existing) {
        return current.map((line) =>
          line.product.id === product.id
            ? { ...line, quantity: line.quantity + quantity }
            : line
        );
      }
      return [...current, { product, quantity }];
    });
  }, []);

  const updateQuantity = useCallback((productId, quantity) => {
    setItems((current) =>
      quantity <= 0
        ? current.filter((line) => line.product.id !== productId)
        : current.map((line) =>
            line.product.id === productId ? { ...line, quantity } : line
          )
    );
  }, []);

  const removeItem = useCallback((productId) => {
    setItems((current) => current.filter((line) => line.product.id !== productId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  // The count shown in the header: total units, not number of lines.
  const count = useMemo(
    () => items.reduce((sum, line) => sum + line.quantity, 0),
    [items]
  );

  // PROVISIONAL total: calculated here only so the user sees something while
  // deciding. The real one is the number the server returns when the order is
  // created, and that is the one that counts.
  const provisionalTotal = useMemo(
    () =>
      items.reduce(
        (sum, line) => sum + Number(line.product.price) * line.quantity,
        0
      ),
    [items]
  );

  const value = useMemo(
    () => ({ items, count, provisionalTotal, addItem, updateQuantity, removeItem, clear }),
    [items, count, provisionalTotal, addItem, updateQuantity, removeItem, clear]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart debe usarse dentro de <CartProvider>.");
  }
  return context;
}
