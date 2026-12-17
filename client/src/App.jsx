
import { Routes, Route, Navigate, Link } from "react-router-dom";

import { CourseProvider } from "./context/CourseContext";
import { SupportProvider } from "./context/SupportContext";
import { AuthProvider, useAuth } from "./context/AuthContext";

import { superAdminRoutes } from "./pages/superadmin/routes";

import RoleDashboard from "./pages/RoleDashboard";
import InstitutionAdminLayout from "./layouts/InstitutionAdminLayout";
import InstitutionSupport from "./pages/institutionadmin/InstitutionSupport";

import LandingPage from "./pages/public/LandingPage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";

import ProtectedRoute from "./routes/ProtectedRoute";
import { roleRoutes } from "./routes/roleRoutes";

function DashboardRedirect() {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={roleRoutes[user.role] || "/"} replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardRedirect />} />

        {Object.entries(roleRoutes).map(([role, path]) => (
          <Route
            key={role}
            path={path}
            element={<RoleDashboard />}
          />
        ))}

        <Route path="/institution-admin" element={<InstitutionAdminLayout />}>
          <Route index element={<Navigate to="support" replace />} />
          <Route path="support" element={<InstitutionSupport />} />
        </Route>

        {superAdminRoutes}
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <CourseProvider>
        <SupportProvider>
          <AppRoutes />
        </SupportProvider>
      </CourseProvider>
    </AuthProvider>
  );
}

export default App;
