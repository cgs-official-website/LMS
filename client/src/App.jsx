
import { Routes, Route, Navigate, Link } from "react-router-dom";

import { CourseProvider } from "./context/CourseContext";
import { SupportProvider } from "./context/SupportContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";

import { superAdminRoutes } from "./pages/superadmin/routes";

import RoleDashboard from "./pages/RoleDashboard";
import InstitutionAdminLayout from "./layouts/InstitutionAdminLayout";
import InstitutionSupport from "./pages/institutionadmin/InstitutionSupport";

import LandingPage from "./pages/public/LandingPage";
import PublicCoursesPage from "./pages/public/PublicCoursesPage";
import OurServicesPage from "./pages/public/OurServicesPage";
import SubscriptionPlansPage from "./pages/public/SubscriptionPlansPage";
import InstitutionRegisterPage from "./pages/public/InstitutionRegisterPage";
import InstructorRegisterPage from "./pages/public/InstructorRegisterPage";
import PolicyInfoPage from "./pages/public/PolicyInfoPage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import ActivateInstructorPage from "./pages/auth/ActivateInstructorPage";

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
      <Route path="/courses" element={<PublicCoursesPage />} />
      <Route path="/services" element={<OurServicesPage />} />
      <Route path="/our-services" element={<OurServicesPage />} />
      <Route path="/subscription-plans" element={<SubscriptionPlansPage />} />
      <Route path="/register-institution" element={<InstitutionRegisterPage />} />
      <Route path="/register-instructor" element={<InstructorRegisterPage />} />
      <Route path="/info/:topic" element={<PolicyInfoPage />} />

      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/activate-instructor" element={<ActivateInstructorPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardRedirect />} />

        {Object.entries(roleRoutes)
          .filter(([role]) => role !== "SUPER_ADMIN" && role !== "INSTITUTION_ADMIN")
          .map(([role, path]) => (
            <Route
              key={role}
              path={path}
              element={<RoleDashboard />}
            />
          ))}

        <Route
          path="/super-admin/dashboard"
          element={<Navigate to="/superadmin/dashboard" replace />}
        />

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
      <NotificationProvider>
        <CourseProvider>
          <SupportProvider>
            <AppRoutes />
          </SupportProvider>
        </CourseProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
