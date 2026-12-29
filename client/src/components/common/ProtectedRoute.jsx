import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { HOME_PATHS } from "../../utils/roles";

export default function ProtectedRoute({ role, children }) {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={HOME_PATHS[user.role]} replace />;

  return children;
}