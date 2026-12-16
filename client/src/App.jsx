import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/common/ProtectedRoute";
import PanelLayout from "./components/common/PanelLayout";
import DashboardPage from "./components/common/DashboardPage";
import ListPage from "./components/common/ListPage";
import CreateUserPage from "./components/common/CreateUserPage";
import LoginPage from "./pages/LoginPage";
import TeacherLessonsPage from "./pages/teacher/TeacherLessonsPage";
import TeacherAssignmentsPage from "./pages/teacher/TeacherAssignmentsPage";
import StudentLessonsPage from "./pages/student/StudentLessonsPage";
import StudentAssignmentsPage from "./pages/student/StudentAssignmentsPage";
import TeacherLayout from "./layouts/TeacherLayout";
import TeacherDashboard from "./panels/teacher/dashboard/TeacherDashboard";
import TeacherResourcesPage from "./pages/teacher/TeacherResourcesPage";
import TeacherAssessmentsPage from "./pages/teacher/TeacherAssessmentsPage";
import StudentAssessmentsPage from "./pages/student/StudentAssessmentsPage";
import StudentAssessmentResultsPage from "./pages/student/StudentAssessmentResultsPage";
import TeacherAssessmentEvaluationPage from "./pages/teacher/TeacherAssessmentEvaluationPage";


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
];

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Student panel */}
          <Route
            path="/student"
            element={
              <ProtectedRoute role="STUDENT">
                <PanelLayout title="Student" links={studentLinks} />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage title="Dashboard" endpoint="/student/dashboard" />} />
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
            <Route path="profile" element={<DashboardPage title="Profile" endpoint="/student/profile" />} />
            <Route path="assessments" element={<StudentAssessmentsPage />} />
<Route path="results" element={<StudentAssessmentResultsPage />} />
          </Route>
          {/* Teacher panel */}
<Route
  path="/teacher"
  element={
    <ProtectedRoute role="TEACHER">
      <TeacherLayout />
    </ProtectedRoute>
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

  <Route path="ai-content" element={<Navigate to="/teacher" replace />} />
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
    path="*"
    element={
      <div className="teacher-dashboard-card">
        <h2>Module coming soon</h2>
        <p>
          This Teacher module will be implemented in a later development stage.
        </p>
      </div>
    }
  />
  <Route
  path="assessments/:id/evaluation"
  element={<TeacherAssessmentEvaluationPage />}
/>
</Route>

          

          {/* Institution admin panel */}
          <Route
            path="/institution"
            element={
              <ProtectedRoute role="INSTITUTION_ADMIN">
                <PanelLayout title="Institution" links={institutionLinks} />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage title="Dashboard" endpoint="/institution/dashboard" />} />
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
                    { name: "password", label: "Temporary password", type: "password" },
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
                    { name: "password", label: "Temporary password", type: "password" },
                    { name: "rollNumber", label: "Roll number" },
                  ]}
                />
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}