
import { Routes, Route, Navigate, Link } from "react-router-dom";
import { CourseProvider } from "./context/CourseContext";
import { SupportProvider } from "./context/SupportContext";
import { superAdminRoutes } from "./pages/superadmin/routes";
import InstitutionAdminLayout from "./layouts/InstitutionAdminLayout";
import InstitutionSupport from "./pages/institutionadmin/InstitutionSupport";

function App() {
  return (
    <CourseProvider>
      <SupportProvider>
        <Routes>
          <Route
            path="/"
            element={
              <div style={{ padding: 32, fontFamily: "system-ui, sans-serif" }}>
                <h1>Unified LMS</h1>
                <p style={{ margin: "8px 0 16px", color: "#64748b" }}>Learning Management System</p>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  <Link to="/superadmin/dashboard">Super Admin Dashboard</Link>
                  <Link to="/institution-admin/support">Institution Admin Support</Link>
                </div>
              </div>
            }
          />

          <Route path="/institution-admin" element={<InstitutionAdminLayout />}>
            <Route index element={<Navigate to="support" replace />} />
            <Route path="support" element={<InstitutionSupport />} />
          </Route>

          {superAdminRoutes}
        </Routes>
      </SupportProvider>
    </CourseProvider>
  );
}

export default App;
