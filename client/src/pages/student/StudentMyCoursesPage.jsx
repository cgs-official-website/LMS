import TeacherMyCoursesPage from "../teacher/TeacherMyCoursesPage";
import "../../styles/student/student-my-courses.css";

export default function StudentMyCoursesPage() {
  return (
    <main className="student-my-courses-page">
      <section className="student-public-courses">
        <TeacherMyCoursesPage />
      </section>
    </main>
  );
}