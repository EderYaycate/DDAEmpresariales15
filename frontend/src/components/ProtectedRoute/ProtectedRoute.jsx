import { Navigate, useLocation } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

/** Hides the screen from whoever is not logged in.
 *
 * This is convenience, not security: the real lock is IsAuthenticated in the
 * Django views. Someone can always call the API without opening React.
 */
export default function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/ingresar" replace state={{ from: location.pathname }} />;
  }
  return children;
}
