import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

/** Hides the shop's screens from customers.
 *
 * Like ProtectedRoute, this is tidiness and not security: the real check is
 * IsStaffOrReadOnly in the Django views, which runs again on every write and
 * cannot be skipped by typing the address by hand. What this adds is that a
 * customer is not shown a form whose Save button would answer 403.
 */
export default function StaffRoute({ children }) {
  const { isAuthenticated, isStaff } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/ingresar" replace state={{ from: location.pathname }} />;
  }
  if (!isStaff) {
    return <Navigate to="/" replace />;
  }
  return children;
}
