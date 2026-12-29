import { useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";

import { CourseProvider } from "./context/CourseContext";
import { SupportProvider } from "./context/SupportContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";

import { superAdminRoutes } from "./pages/superadmin/routes";

import RoleDashboard from "./pages/RoleDashboard";
import InstitutionAdminLayout from "./layouts/InstitutionAdminLayout";
import InstitutionSupport from "./pages/institutionadmin/InstitutionSupport";

import InstructorLayout from "./layouts/InstructorLayout";
import InstructorDashboard from "./pages/instructor/InstructorDashboard";
import InstructorCourses from "./pages/instructor/InstructorCourses";
import InstructorCourseBuilder from "./pages/instructor/InstructorCourseBuilder";
import InstructorAssignments from "./pages/instructor/InstructorAssignments";
import InstructorQuizzes from "./pages/instructor/InstructorQuizzes";
import InstructorLiveClasses from "./pages/instructor/InstructorLiveClasses";
import InstructorLearners from "./pages/instructor/InstructorLearners";
import InstructorDiscussions from "./pages/instructor/InstructorDiscussions";
import InstructorCertificates from "./pages/instructor/InstructorCertificates";
import InstructorEarnings from "./pages/instructor/InstructorEarnings";
import InstructorReviews from "./pages/instructor/InstructorReviews";
import InstructorAnnouncements from "./pages/instructor/InstructorAnnouncements";

import IndividualLearnerLayout from "./layouts/IndividualLearnerLayout";
import LearnerDashboard from "./pages/learner/LearnerDashboard";
import LearnerExplore from "./pages/learner/LearnerExplore";
import LearnerMyCourses from "./pages/learner/LearnerMyCourses";
import LearnerCoursePlayer from "./pages/learner/LearnerCoursePlayer";
import LearnerAssignments from "./pages/learner/LearnerAssignments";
import LearnerQuizzes from "./pages/learner/LearnerQuizzes";
import LearnerLiveClasses from "./pages/learner/LearnerLiveClasses";
import LearnerWishlist from "./pages/learner/LearnerWishlist";
import LearnerCertificates from "./pages/learner/LearnerCertificates";
import LearnerHistory from "./pages/learner/LearnerHistory";
import LearnerPayments from "./pages/learner/LearnerPayments";
import LearnerNotifications from "./pages/learner/LearnerNotifications";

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

const DEDICATED_PORTAL_ROLES = new Set([
  "SUPER_ADMIN",
  "INSTITUTION_ADMIN",
  "INSTRUCTOR",
  "INDIVIDUAL_LEARNER",
]);

function ScrollManager() {
  const { pathname, hash, search, key } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const scrollToTarget = (attempt = 0) => {
        const target = document.getElementById(targetId);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
        if (attempt < 12) {
          window.requestAnimationFrame(() => scrollToTarget(attempt + 1));
        }
      };

      const rafId = window.requestAnimationFrame(() => scrollToTarget(0));
      return () => window.cancelAnimationFrame(rafId);
    }

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    return undefined;
  }, [pathname, hash, search, key]);

  return null;
}

function DashboardRedirect() {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={roleRoutes[user.role] || "/"} replace />;
}

function AppRoutes() {
  return (
    <>
      <ScrollManager />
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
            .filter(([role]) => !DEDICATED_PORTAL_ROLES.has(role))
            .map(([role, path]) => (
              <Route key={role} element={<ProtectedRoute allowedRoles={[role]} />}>
                <Route path={path} element={<RoleDashboard />} />
              </Route>
            ))}

          <Route
            path="/super-admin/dashboard"
            element={<Navigate to="/superadmin/dashboard" replace />}
          />

          <Route element={<ProtectedRoute allowedRoles={["INSTITUTION_ADMIN"]} />}>
            <Route path="/institution-admin" element={<InstitutionAdminLayout />}>
              <Route index element={<Navigate to="support" replace />} />
              <Route path="support" element={<InstitutionSupport />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["INSTRUCTOR"]} />}>
            <Route path="/instructor" element={<InstructorLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<InstructorDashboard />} />
              <Route path="courses" element={<InstructorCourses />} />
              <Route path="courses/:courseId" element={<InstructorCourseBuilder />} />
              <Route path="assignments" element={<InstructorAssignments />} />
              <Route path="quizzes" element={<InstructorQuizzes />} />
              <Route path="live-classes" element={<InstructorLiveClasses />} />
              <Route path="learners" element={<InstructorLearners />} />
              <Route path="discussions" element={<InstructorDiscussions />} />
              <Route path="certificates" element={<InstructorCertificates />} />
              <Route path="earnings" element={<InstructorEarnings />} />
              <Route path="reviews" element={<InstructorReviews />} />
              <Route path="announcements" element={<InstructorAnnouncements />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["INDIVIDUAL_LEARNER"]} />}>
            <Route path="/learner" element={<IndividualLearnerLayout />}>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<LearnerDashboard />} />
              <Route path="explore" element={<LearnerExplore />} />
              <Route path="my-courses" element={<LearnerMyCourses />} />
              <Route path="courses/:courseId" element={<LearnerCoursePlayer />} />
              <Route path="assignments" element={<LearnerAssignments />} />
              <Route path="quizzes" element={<LearnerQuizzes />} />
              <Route path="live-classes" element={<LearnerLiveClasses />} />
              <Route path="wishlist" element={<LearnerWishlist />} />
              <Route path="certificates" element={<LearnerCertificates />} />
              <Route path="history" element={<LearnerHistory />} />
              <Route path="payments" element={<LearnerPayments />} />
              <Route path="announcements" element={<LearnerNotifications />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["SUPER_ADMIN"]} />}>
            {superAdminRoutes}
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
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
