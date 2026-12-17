import React from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";
import { CourseProvider } from "./context/CourseContext";
import { SupportProvider } from "./context/SupportContext";

import { superAdminRoutes } from "./pages/superadmin/routes";

import CommonProtectedRoute from "./routes/ProtectedRoute";
import PanelProtectedRoute from "./components/common/ProtectedRoute";

import { roleRoutes } from "./routes/roleRoutes";

import LandingPage from "./pages/public/LandingPage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import RoleDashboard from "./pages/RoleDashboard";

import PanelLayout from "./components/common/PanelLayout";
import TeacherLayout from "./layouts/TeacherLayout";

import DashboardPage from "./components/common/DashboardPage";
import ListPage from "./components/common/ListPage";
import CreateUserPage from "./components/common/CreateUserPage";

import InstitutionSupport from "./pages/institutionadmin/InstitutionSupport";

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

import StudentLessonsPage from "./pages/student/StudentLessonsPage";
import StudentAssignmentsPage from "./pages/student/StudentAssignmentsPage";
import StudentAssessmentsPage from "./pages/student/StudentAssessmentsPage";
import StudentAssessmentResultsPage from "./pages/student/StudentAssessmentResultsPage";


const studentLinks = [
  { to: "/student", label: "Dashboard" },
  { to: "/student/courses", label: "My courses" },
  { to: "/student/lessons", label: "Lessons" },
  { to: "/student/assignments", label: "Assignments" },
  { to: "/student/assessments", label: "Examinations" },
  { to: "/student/results", label: "Assessment Results" },
  { to: "/student/profile", label: "Profile" },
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
  { to: "/institution/teachers", label: "Teachers" },
  { to: "/institution/students", label: "Students" },
  { to: "/institution/add-teacher", label: "Add teacher" },
  { to: "/institution/add-student", label: "Add student" },
  { to: "/institution/support", label: "Support" },
];


function DashboardRedirect() {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Navigate
      to={roleRoutes[user.role] || "/"}
      replace
    />
  );
}


function AppRoutes() {
  return (
    <Routes>

      {/* PUBLIC PAGES */}

      <Route path="/" element={<LandingPage />} />

      <Route path="/login" element={<LoginPage />} />

      <Route path="/register" element={<RegisterPage />} />


      {/* COMMON AUTHENTICATED ROUTES */}

      <Route element={<CommonProtectedRoute />}>

        <Route
          path="/dashboard"
          element={<DashboardRedirect />}
        />

        {/* Other role dashboards */}

        {Object.entries(roleRoutes)
          .filter(
            ([role]) =>
              ![
                "SUPER_ADMIN",
                "INSTITUTION_ADMIN",
                "TEACHER",
                "STUDENT",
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


      {/* SUPER ADMIN ROUTES FROM MAIN */}

      {superAdminRoutes}


      {/* STUDENT PANEL */}

      <Route
        path="/student"
        element={
          <PanelProtectedRoute role="STUDENT">
            <PanelLayout
              title="Student"
              links={studentLinks}
            />
          </PanelProtectedRoute>
        }
      >

        <Route
          index
          element={
            <DashboardPage
              title="Dashboard"
              endpoint="/student/dashboard"
            />
          }
        />

        <Route
          path="courses"
          element={
            <ListPage
              title="My courses"
              endpoint="/student/courses"
              columns={[
                { key: "name", label: "Subject" },
                { key: "code", label: "Code" },
                { key: "teacher", label: "Teacher" },
              ]}
            />
          }
        />

        <Route path="lessons" element={<StudentLessonsPage />} />

        <Route path="assignments" element={<StudentAssignmentsPage />} />

        <Route
          path="profile"
          element={
            <DashboardPage
              title="Profile"
              endpoint="/student/profile"
            />
          }
        />

        <Route path="assessments" element={<StudentAssessmentsPage />} />

        <Route path="results" element={<StudentAssessmentResultsPage />} />

      </Route>


      {/* TEACHER PANEL */}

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

        <Route path="assignments" element={<TeacherAssignmentsPage />} />

        <Route path="assessments" element={<TeacherAssessmentsPage />} />

        <Route
          path="profile"
          element={
            <DashboardPage
              title="Profile"
              endpoint="/teacher/profile"
            />
          }
        />

        <Route
          path="assessments/:id/evaluation"
          element={<TeacherAssessmentEvaluationPage />}
        />

        <Route path="gradebook" element={<TeacherGradebookPage />} />

        <Route path="attendance" element={<TeacherAttendancePage />} />

        <Route path="remedial-learning" element={<TeacherRemedialPage />} />

        <Route path="timetable" element={<TeacherTimetablePage />} />

        <Route path="absent-catchup" element={<TeacherCatchUpPage />} />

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


      {/* INSTITUTION ADMIN PANEL */}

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

        <Route
          index
          element={
            <DashboardPage
              title="Dashboard"
              endpoint="/institution/dashboard"
            />
          }
        />

        <Route
          path="teachers"
          element={
            <ListPage
              title="Teachers"
              endpoint="/institution/teachers"
              columns={[
                { key: "employeeCode", label: "Employee code" },
                { key: "name", label: "Name" },
                { key: "email", label: "Email" },
                { key: "isActive", label: "Active" },
              ]}
            />
          }
        />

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
                { name: "employeeCode", label: "Employee code" },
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
                { name: "rollNumber", label: "Roll number" },
              ]}
            />
          }
        />

        <Route
          path="support"
          element={<InstitutionSupport />}
        />

      </Route>


      {/* FALLBACK */}

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>
  );
}


export default function App() {
  return (
    <CourseProvider>
      <SupportProvider>
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </SupportProvider>
    </CourseProvider>
  );
}