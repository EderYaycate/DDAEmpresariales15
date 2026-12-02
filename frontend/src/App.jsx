import { Route, Routes } from "react-router-dom";

import Header from "./components/Header/Header";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";
import StaffRoute from "./components/StaffRoute/StaffRoute";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import CartPage from "./pages/CartPage";
import CatalogPage from "./pages/CatalogPage";
import LoginPage from "./pages/LoginPage";
import MyOrdersPage from "./pages/MyOrdersPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import ProductFormPage from "./pages/ProductFormPage";

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <div className="app">
          <Header />
          <main className="container">
            <Routes>
              <Route path="/" element={<CatalogPage />} />
              <Route
                path="/productos/nuevo"
                element={
                  <StaffRoute>
                    <ProductFormPage />
                  </StaffRoute>
                }
              />
              <Route path="/productos/:id" element={<ProductDetailPage />} />
              <Route
                path="/productos/:id/editar"
                element={
                  <StaffRoute>
                    <ProductFormPage />
                  </StaffRoute>
                }
              />
              <Route path="/carrito" element={<CartPage />} />
              <Route path="/ingresar" element={<LoginPage />} />
              <Route
                path="/mis-pedidos"
                element={
                  <ProtectedRoute>
                    <MyOrdersPage />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </main>
          <footer className="footer">
            DAE · Semana 15 · Seguridad en una aplicación de comercio electrónico
          </footer>
        </div>
      </CartProvider>
    </AuthProvider>
  );
}
