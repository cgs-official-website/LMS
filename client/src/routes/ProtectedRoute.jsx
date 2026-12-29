import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { getRoleRoute } from "./roleRoutes";

function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="auth-loading">
        <div className="auth-spinner"></div>
        <p>Loading your account...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const normalizedRole = String(user.role || "").trim().toUpperCase();
  if (allowedRoles && !allowedRoles.includes(normalizedRole)) {
    return (
      <Navigate to={getRoleRoute(normalizedRole)} replace />
    );
  }

  return <Outlet />;
}

export default ProtectedRoute;