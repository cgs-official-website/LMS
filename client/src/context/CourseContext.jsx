// Single source of truth for courses. Wrap the whole app once (see App.jsx snippet) so the
// Super Admin and Teacher dashboards read and write the SAME records.
// manages shared course data between dashboards.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { INITIAL_COURSES, INSTRUCTORS } from "../data/courseData";

const KEY = "lms_courses_dummy_v2"; // dummy persistence so a refresh keeps your test data
const CourseContext = createContext(null);
const uid = (p) => `${p}-${Math.random().toString(36).slice(2, 9)}`;

export function CourseProvider({ children }) {
  const [courses, setCourses] = useState(() => {
    try { const saved = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(saved) && saved.length) return saved; } catch { /* use dummy data */ }
    return INITIAL_COURSES;
  });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(courses)); } catch { /* storage blocked */ } }, [courses]);

  const patch = useCallback((id, fn) => setCourses((list) => list.map((c) => (c.id === id ? { ...c, ...fn(c) } : c))), []);
  const addTo = (key) => (courseId, item) => patch(courseId, (c) => ({ [key]: [...c[key], { id: uid(key[0]), ...item }] }));

  const api = useMemo(() => ({
    courses,
    instructors: INSTRUCTORS,
    getCourse: (id) => courses.find((c) => c.id === id),
    coursesForInstructor: (instructorId) => courses.filter((c) => c.instructorId === instructorId), // Teacher "My Courses"

    // ----- Super Admin -----
    addCourse: (d) => {
      const instructor = INSTRUCTORS.find((i) => i.id === d.instructorId);
      const course = {
        id: Math.max(0, ...courses.map((c) => c.id)) + 1, title: d.title, description: d.description, category: d.category,
        type: d.type, price: d.type === "Free" ? 0 : d.price, hours: d.hours, institution: d.institution || null,
        instructorId: instructor.id, instructor: instructor.name, status: "Draft", reviewNote: "",
        createdAt: new Date().toLocaleDateString("en-CA"), enrolled: 0, rating: 0, ratings: 0, learn: [],
        modules: d.modules.map((m) => ({ id: uid("m"), title: m.title, lessons: m.lessons.map((t) => ({ id: uid("l"), title: t })) })),
        materials: [], quizzes: [], assignments: [],
      };
      setCourses((list) => [course, ...list]);
      return course;
    },
    deleteCourse: (id) => setCourses((list) => list.filter((c) => c.id !== id)),
    setStatus: (id, status, reviewNote = "") => patch(id, () => ({ status, reviewNote })), // approve / reject / publish / unpublish

    // ----- Teacher: manage content of their own courses -----
    addModule: (courseId, title) => patch(courseId, (c) => ({ modules: [...c.modules, { id: uid("m"), title, lessons: [] }] })),
    addLesson: (courseId, moduleId, title) =>
      patch(courseId, (c) => ({ modules: c.modules.map((m) => (m.id === moduleId ? { ...m, lessons: [...m.lessons, { id: uid("l"), title }] } : m)) })),
    removeLesson: (courseId, moduleId, lessonId) =>
      patch(courseId, (c) => ({ modules: c.modules.map((m) => (m.id === moduleId ? { ...m, lessons: m.lessons.filter((l) => l.id !== lessonId) } : m)) })),
    addMaterial: addTo("materials"),       // { name, type, moduleId }
    addQuiz: addTo("quizzes"),             // { title, moduleId, questions }
    addAssignment: addTo("assignments"),   // { title, moduleId, dueDate, points }

    // Teacher submits for review. Only Draft or Rejected courses can be submitted.
    submitForReview: (courseId) => {
      const c = courses.find((x) => x.id === courseId);
      if (!c) return { ok: false, message: "Course not found." };
      if (!["Draft", "Rejected"].includes(c.status)) return { ok: false, message: "This course is already submitted or published." };
      if (!c.modules.some((m) => m.lessons.length)) return { ok: false, message: "Add at least one lesson before submitting." };
      patch(courseId, () => ({ status: "Pending", reviewNote: "" }));
      return { ok: true, message: "Submitted for Super Admin review." };
    },
  }), [courses, patch]);

  return <CourseContext.Provider value={api}>{children}</CourseContext.Provider>;
}

export function useCourses() {
  const ctx = useContext(CourseContext);
  if (!ctx) throw new Error("useCourses must be used inside <CourseProvider>");
  return ctx;
}
