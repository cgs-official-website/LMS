import { Route, Navigate } from "react-router-dom";
import SuperAdminLayout from "../../layouts/SuperAdminLayout";
import Dashboard from "./Dashboard";
import Organizations from "./Organizations";
import Plans from "./Plans";
import Payments from "./Payments";
import Users from "./Users";
import Support from "./Support";
import Reports from "./Reports";
import Settings from "./Settings";
import Instructors from "./Instructors";
import Courses from "./Courses";
import EmailTemplates from "./EmailTemplates";
import Notifications from "./Notifications";


export const superAdminRoutes = (
  <Route path="/superadmin" element={<SuperAdminLayout />}>
    <Route index element={<Navigate to="dashboard" replace />} />
    <Route path="dashboard" element={<Dashboard />} />
    <Route path="organizations" element={<Organizations />} />
    <Route path="plans" element={<Plans />} />
    <Route path="payments" element={<Payments />} />
    <Route path="users" element={<Users />} />
    <Route path="instructors" element={<Instructors />} />
    <Route path="support" element={<Support />} />
    <Route path="reports" element={<Reports />} />
    <Route path="settings" element={<Settings />} />
    <Route path="courses" element={<Courses />} />
    <Route path="email-templates" element={<EmailTemplates />} />
    <Route path="notifications" element={<Notifications />} />
  </Route>
);
