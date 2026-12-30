
import React, { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import { CourseProvider } from "./context/CourseContext";
import { SupportProvider } from "./context/SupportContext";

import { superAdminRoutes } from "./pages/superadmin/routes";
import { roleRoutes } from "./routes/roleRoutes";

import CommonProtectedRoute from "./routes/ProtectedRoute";
import PanelProtectedRoute from "./components/common/ProtectedRoute";

// Public and authentication pages
import LandingPage from "./pages/public/LandingPage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import PublicCoursesPage from "./pages/public/PublicCoursesPage";
import OurServicesPage from "./pages/public/OurServicesPage";
import SubscriptionPlansPage from "./pages/public/SubscriptionPlansPage";
import InstitutionRegisterPage from "./pages/public/InstitutionRegisterPage";
import InstructorRegisterPage from "./pages/public/InstructorRegisterPage";
import PolicyInfoPage from "./pages/public/PolicyInfoPage";
import ActivateInstructorPage from "./pages/auth/ActivateInstructorPage";
import RoleDashboard from "./pages/RoleDashboard";

// Shared layouts and components
import PanelLayout from "./components/common/PanelLayout";
import TeacherLayout from "./layouts/TeacherLayout";
import StudentPanelLayout from "./layouts/StudentPanelLayout";
import ListPage from "./components/common/ListPage";
import CreateUserPage from "./components/common/CreateUserPage";
import LiveClassRoomPage from "./pages/common/LiveClassRoomPage";

// Institution Admin pages
import InstitutionDashboard from "./pages/institutionadmin/Dashboard";
import InstitutionPeople from "./pages/institutionadmin/People";
import AcademicSetup from "./pages/institutionadmin/AcademicSetup";
import RolesPermissions from "./pages/institutionadmin/RolesPermissions";
import SponsoredCourses from "./pages/institutionadmin/SponsoredCourses";
import InstitutionBilling from "./pages/institutionadmin/Billing";
import InstitutionReports from "./pages/institutionadmin/Reports";
import InstitutionSupport from "./pages/institutionadmin/InstitutionSupport";
import InstitutionSettings from "./pages/institutionadmin/Settings";
import InstitutionProfileDetails from "./pages/institutionadmin/ProfileDetails";

// Teacher pages
import TeacherDashboard from "./panels/teacher/dashboard/TeacherDashboard";
import TeacherLessonsPage from "./pages/teacher/TeacherLessonsPage";
import TeacherAssignmentsPage from "./pages/teacher/TeacherAssignmentsPage";
import TeacherResourcesPage from "./pages/teacher/TeacherResourcesPage";
import TeacherAssessmentsPage from "./pages/teacher/TeacherAssessmentsPage";
import TeacherAssessmentEvaluationPage from "./pages/teacher/TeacherAssessmentEvaluationPage";
import TeacherGradebookPage from "./pages/teacher/TeacherGradebookPage";
import TeacherAttendancePage from "./pages/teacher/TeacherAttendancePage";
import TeacherRemedialPage from "./pages/teacher/TeacherRemedialPage";
import TeacherTimetablePage from "./pages/teacher/TeacherTimetablePage";
import TeacherCatchUpPage from "./pages/teacher/TeacherCatchUpPage";
import Notifications from "./panels/teacher/notifications/notifications.jsx";
import TeacherLiveClassesPage from "./pages/teacher/TeacherLiveClassesPage";
import TeacherLiveClassParticipantsPage from "./pages/teacher/TeacherLiveClassParticipantsPage";
import HelpSupport from "./panels/teacher/help-support/HelpSupport";
import Analytics from "./panels/teacher/analytics/analytics.jsx";
import Performance from "./panels/teacher/performance/performance.jsx";
import TeacherSettingsPage from "./pages/teacher/TeacherSettingsPage";
import TeacherCreateCoursePage from "./pages/teacher/TeacherCreateCoursePage";
import TeacherMyCoursesPage from "./pages/teacher/TeacherMyCoursesPage";
import TeacherCertificatesPage from "./pages/teacher/TeacherCertificatesPage";
import TeacherProfilePage from "./pages/teacher/TeacherProfilePage";

// Student pages
import StudentLessonsPage from "./pages/student/StudentLessonsPage";
import StudentAssignmentsPage from "./pages/student/StudentAssignmentsPage";
import StudentAssessmentsPage from "./pages/student/StudentAssessmentsPage";
import StudentLiveClassesPage from "./pages/student/StudentLiveClassesPage";
import StudentResourcesPage from "./pages/student/StudentResourcesPage";
import StudentDashboardPage from "./pages/student/StudentDashboardPage";
import StudentAttendancePage from "./pages/student/StudentAttendancePage";
import StudentRevisionsPage from "./pages/student/StudentRevisionsPage";
import StudentMistakesPage from "./pages/student/StudentMistakesPage";
import StudentMyCoursesPage from "./pages/student/StudentMyCoursesPage";
import StudentCertificatesPage from "./pages/student/StudentCertificatesPage";
import StudentSettingsPage from "./pages/student/StudentSettingsPage";
import StudentHelpPage from "./pages/student/StudentHelpPage";
import StudentProfilePage from "./pages/student/StudentProfilePage";
import StudentSponsoredCoursesPage from "./pages/student/StudentSponsoredCoursesPage";

// Independent Instructor pages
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

// Individual Learner pages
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
import PublicCoursePlayer from "./pages/shared/PublicCoursePlayer";

// --------------------------------------------------
// SIDEBAR LINKS
// --------------------------------------------------

const studentLinks = [
  { to: "/student", label: "Dashboard" },
  { to: "/student/lessons", label: "Lessons" },
  { to: "/student/revisions", label: "Revision Reminders" },
  { to: "/student/resources", label: "Resources" },
  { to: "/student/assignments", label: "Assignments" },
  { to: "/student/assessments", label: "Examinations" },
  { to: "/student/live-classes", label: "Live Classes" },
  { to: "/student/attendance", label: "Attendance" },
  { to: "/student/mistakes", label: "Mistake Notebook" },
];

const teacherLinks = [
  { to: "/teacher", label: "Dashboard" },
  { to: "/teacher/classes", label: "My classes" },
  { to: "/teacher/students", label: "My students" },
  { to: "/teacher/lessons", label: "Lessons" },
  { to: "/teacher/assignments", label: "Assignments" },
  { to: "/teacher/assessments", label: "Assessments" },
  { to: "/teacher/profile", label: "Profile" },
];

const institutionLinks = [
  { to: "/institution", label: "Dashboard" },
  { to: "/institution/people", label: "People" },
  { to: "/institution/setup", label: "Academic setup" },
  { to: "/institution/roles", label: "Roles & permissions" },
  { to: "/institution/sponsored", label: "Sponsored courses" },
  { to: "/institution/billing", label: "Billing" },
  { to: "/institution/reports", label: "Reports" },
  { to: "/institution/support", label: "Support" },
  { to: "/institution/settings", label: "Settings" },
];

// --------------------------------------------------
// SCROLL MANAGER
// --------------------------------------------------

function ScrollManager() {
  const { pathname, hash, search, key } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);

      const scrollToTarget = (attempt = 0) => {
        const target = document.getElementById(targetId);

        if (target) {
          target.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
          return;
        }

        if (attempt < 12) {
          window.requestAnimationFrame(() => scrollToTarget(attempt + 1));
        }
      };

      const rafId = window.requestAnimationFrame(() => scrollToTarget(0));

      return () => window.cancelAnimationFrame(rafId);
    }

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "auto",
    });

    return undefined;
  }, [pathname, hash, search, key]);

  return null;
}

// --------------------------------------------------
// DASHBOARD REDIRECT
// --------------------------------------------------

function DashboardRedirect() {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={roleRoutes[user.role] || "/"} replace />;
}

// --------------------------------------------------
// APPLICATION ROUTES
// --------------------------------------------------

function AppRoutes() {
  return (
    <>
      <ScrollManager />

      <Routes>
        {/* PUBLIC PAGES */}

        <Route path="/" element={<LandingPage />} />
        <Route path="/courses" element={<PublicCoursesPage />} />
        <Route path="/services" element={<OurServicesPage />} />
        <Route path="/our-services" element={<OurServicesPage />} />
        <Route
          path="/subscription-plans"
          element={<SubscriptionPlansPage />}
        />
        <Route
          path="/register-institution"
          element={<InstitutionRegisterPage />}
        />
        <Route
          path="/register-instructor"
          element={<InstructorRegisterPage />}
        />
        <Route path="/info/:topic" element={<PolicyInfoPage />} />

        {/* AUTHENTICATION */}

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/activate-instructor"
          element={<ActivateInstructorPage />}
        />

        {/* COMMON AUTHENTICATED ROUTES */}

        <Route element={<CommonProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardRedirect />} />

          {Object.entries(roleRoutes)
            .filter(
              ([role]) =>
                ![
                  "SUPER_ADMIN",
                  "INSTITUTION_ADMIN",
                  "TEACHER",
                  "STUDENT",
                  "INSTRUCTOR",
                  "INDIVIDUAL_LEARNER",
                ].includes(role)
            )
            .map(([role, path]) => (
              <Route
                key={role}
                path={path}
                element={<RoleDashboard />}
              />
            ))}
        </Route>

        {/* SUPER ADMIN PORTAL */}

        <Route
          path="/super-admin/dashboard"
          element={<Navigate to="/superadmin/dashboard" replace />}
        />

        <Route
          element={
            <PanelProtectedRoute role="SUPER_ADMIN">
              <Outlet />
            </PanelProtectedRoute>
          }
        >
          {superAdminRoutes}
        </Route>

        {/* INSTITUTION ADMIN SUPPORT COMPATIBILITY ROUTES */}

        <Route
          path="/institution-admin"
          element={<Navigate to="/institution/support" replace />}
        />

        <Route
          path="/institution-admin/support"
          element={
            <PanelProtectedRoute role="INSTITUTION_ADMIN">
              <InstitutionSupport />
            </PanelProtectedRoute>
          }
        />

        {/* INDEPENDENT INSTRUCTOR PORTAL */}

        <Route
          path="/instructor"
          element={
            <PanelProtectedRoute role="INSTRUCTOR">
              <InstructorLayout />
            </PanelProtectedRoute>
          }
        >
          <Route
            index
            element={<Navigate to="dashboard" replace />}
          />
          <Route path="dashboard" element={<InstructorDashboard />} />
          <Route path="courses" element={<InstructorCourses />} />
          <Route
            path="courses/:courseId"
            element={<InstructorCourseBuilder />}
          />
          <Route
            path="assignments"
            element={<InstructorAssignments />}
          />
          <Route path="quizzes" element={<InstructorQuizzes />} />
          <Route
            path="live-classes"
            element={<InstructorLiveClasses />}
          />
          <Route path="learners" element={<InstructorLearners />} />
          <Route
            path="discussions"
            element={<InstructorDiscussions />}
          />
          <Route
            path="certificates"
            element={<InstructorCertificates />}
          />
          <Route path="earnings" element={<InstructorEarnings />} />
          <Route path="reviews" element={<InstructorReviews />} />
          <Route
            path="announcements"
            element={<InstructorAnnouncements />}
          />
        </Route>

        {/* INDIVIDUAL LEARNER PORTAL */}

        <Route
          path="/learner"
          element={
            <PanelProtectedRoute role="INDIVIDUAL_LEARNER">
              <IndividualLearnerLayout />
            </PanelProtectedRoute>
          }
        >
          <Route
            index
            element={<Navigate to="dashboard" replace />}
          />
          <Route path="dashboard" element={<LearnerDashboard />} />
          <Route path="explore" element={<LearnerExplore />} />
          <Route path="my-courses" element={<LearnerMyCourses />} />
          <Route
            path="courses/:courseId"
            element={<LearnerCoursePlayer />}
          />
          <Route
            path="assignments"
            element={<LearnerAssignments />}
          />
          <Route path="quizzes" element={<LearnerQuizzes />} />
          <Route
            path="live-classes"
            element={<LearnerLiveClasses />}
          />
          <Route path="wishlist" element={<LearnerWishlist />} />
          <Route
            path="certificates"
            element={<LearnerCertificates />}
          />
          <Route path="history" element={<LearnerHistory />} />
          <Route path="payments" element={<LearnerPayments />} />
          <Route
            path="announcements"
            element={<LearnerNotifications />}
          />
        </Route>

        {/* ==========================================
            STUDENT PANEL
        ========================================== */}

        <Route
          path="/student"
          element={
            <PanelProtectedRoute role="STUDENT">
              <StudentPanelLayout links={studentLinks} />
            </PanelProtectedRoute>
          }
        >
          <Route index element={<StudentDashboardPage />} />
          <Route path="courses" element={<StudentMyCoursesPage />} />
          <Route
  path="courses/:courseId/learn"
  element={<PublicCoursePlayer />}
/>
          <Route
            path="certificates"
            element={<StudentCertificatesPage />}
          />
          <Route path="settings" element={<StudentSettingsPage />} />
          <Route path="help" element={<StudentHelpPage />} />
          <Route path="lessons" element={<StudentLessonsPage />} />
          <Route
            path="assignments"
            element={<StudentAssignmentsPage />}
          />
          <Route path="profile" element={<StudentProfilePage />} />
          <Route
            path="assessments"
            element={<StudentAssessmentsPage />}
          />
          <Route
            path="results"
            element={<StudentAssessmentsPage />}
          />
          <Route
            path="live-classes"
            element={<StudentLiveClassesPage />}
          />
          <Route
            path="live-classes/:id/room"
            element={<LiveClassRoomPage />}
          />
          <Route
            path="resources"
            element={<StudentResourcesPage />}
          />
          <Route
            path="attendance"
            element={<StudentAttendancePage />}
          />
          <Route
            path="revisions"
            element={<StudentRevisionsPage />}
          />
          <Route
            path="mistakes"
            element={<StudentMistakesPage />}
          />
          <Route
            path="additional-learning"
            element={<StudentSponsoredCoursesPage />}
          />
        </Route>

        {/* ==========================================
            TEACHER PANEL
        ========================================== */}

        <Route
          path="/teacher"
          element={
            <PanelProtectedRoute role="TEACHER">
              <TeacherLayout />
            </PanelProtectedRoute>
          }
        >
          <Route index element={<TeacherDashboard />} />

          <Route
            path="classes"
            element={
              <ListPage
                title="My classes"
                endpoint="/teacher/classes"
                columns={[
                  { key: "subject", label: "Subject" },
                  { key: "subjectCode", label: "Code" },
                  { key: "className", label: "Class" },
                  { key: "section", label: "Section" },
                  { key: "studentCount", label: "Students" },
                ]}
              />
            }
          />

          <Route
            path="students"
            element={
              <ListPage
                title="My students"
                endpoint="/teacher/students"
                columns={[
                  { key: "rollNumber", label: "Roll no." },
                  { key: "name", label: "Name" },
                  { key: "email", label: "Email" },
                  { key: "className", label: "Class" },
                  { key: "section", label: "Section" },
                ]}
              />
            }
          />

          <Route
            path="ai-content"
            element={<Navigate to="/teacher" replace />}
          />

          <Route path="resources" element={<TeacherResourcesPage />} />
          <Route path="lessons" element={<TeacherLessonsPage />} />
          <Route
            path="assignments"
            element={<TeacherAssignmentsPage />}
          />

          <Route
            path="assessments"
            element={<TeacherAssessmentsPage />}
          />
          <Route
            path="assessments/:id/evaluation"
            element={<TeacherAssessmentEvaluationPage />}
          />
          <Route path="gradebook" element={<TeacherGradebookPage />} />

          <Route path="profile" element={<TeacherProfilePage />} />
          <Route
            path="attendance"
            element={<TeacherAttendancePage />}
          />
          <Route
            path="remedial-learning"
            element={<TeacherRemedialPage />}
          />
          <Route
            path="timetable"
            element={<TeacherTimetablePage />}
          />
          <Route
            path="absent-catchup"
            element={<TeacherCatchUpPage />}
          />
          <Route
            path="live-classes"
            element={<TeacherLiveClassesPage />}
          />
          <Route
            path="live-classes/:id/participants"
            element={<TeacherLiveClassParticipantsPage />}
          />
          <Route
            path="live-classes/:id/room"
            element={<LiveClassRoomPage />}
          />
          <Route path="help" element={<HelpSupport />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="performance" element={<Performance />} />
          <Route
            path="settings"
            element={<TeacherSettingsPage />}
          />
          <Route
            path="create-course"
            element={<TeacherCreateCoursePage />}
          />
          <Route path="courses" element={<TeacherMyCoursesPage />} />
          <Route
  path="courses/:courseId/learn"
  element={<PublicCoursePlayer />}
/>
          <Route
            path="certificates"
            element={<TeacherCertificatesPage />}
          />

          <Route
            path="*"
            element={
              <div className="teacher-dashboard-card">
                <h2>Module coming soon</h2>
                <p>
                  This Teacher module will be implemented in a later
                  development stage.
                </p>
              </div>
            }
          />
        </Route>

        {/* ==========================================
            INSTITUTION ADMIN PANEL
        ========================================== */}

        <Route
          path="/institution"
          element={
            <PanelProtectedRoute role="INSTITUTION_ADMIN">
              <PanelLayout
                title="Institution"
                links={institutionLinks}
              />
            </PanelProtectedRoute>
          }
        >
          <Route index element={<InstitutionDashboard />} />
          <Route path="people" element={<InstitutionPeople />} />
          <Route path="setup" element={<AcademicSetup />} />
          <Route path="roles" element={<RolesPermissions />} />
          <Route
            path="sponsored"
            element={<SponsoredCourses />}
          />
          <Route path="billing" element={<InstitutionBilling />} />
          <Route path="reports" element={<InstitutionReports />} />
          <Route path="support" element={<InstitutionSupport />} />
          <Route path="settings" element={<InstitutionSettings />} />
          <Route
            path="profile"
            element={<InstitutionProfileDetails />}
          />

          {/* Legacy Institution Admin routes */}

          <Route
            path="students"
            element={
              <ListPage
                title="Students"
                endpoint="/institution/students"
                columns={[
                  { key: "rollNumber", label: "Roll no." },
                  { key: "name", label: "Name" },
                  { key: "email", label: "Email" },
                  { key: "className", label: "Class" },
                  { key: "section", label: "Section" },
                  { key: "isActive", label: "Active" },
                ]}
              />
            }
          />

          <Route
            path="add-teacher"
            element={
              <CreateUserPage
                title="Add teacher"
                endpoint="/institution/teachers"
                fields={[
                  { name: "email", label: "Email", type: "email" },
                  { name: "firstName", label: "First name" },
                  { name: "lastName", label: "Last name" },
                  {
                    name: "password",
                    label: "Temporary password",
                    type: "password",
                  },
                  {
                    name: "employeeCode",
                    label: "Employee code",
                  },
                ]}
              />
            }
          />

          <Route
            path="add-student"
            element={
              <CreateUserPage
                title="Add student"
                endpoint="/institution/students"
                fields={[
                  { name: "email", label: "Email", type: "email" },
                  { name: "firstName", label: "First name" },
                  { name: "lastName", label: "Last name" },
                  {
                    name: "password",
                    label: "Temporary password",
                    type: "password",
                  },
                  {
                    name: "rollNumber",
                    label: "Roll number",
                  },
                ]}
              />
            }
          />
        </Route>

        {/* FALLBACK */}

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

// --------------------------------------------------
// ROOT APPLICATION
// --------------------------------------------------

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <CourseProvider>
            <SupportProvider>
              <AppRoutes />
            </SupportProvider>
          </CourseProvider>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
