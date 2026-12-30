import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";
import { useNotifications } from "./NotificationContext";

const CourseContext = createContext(null);

const STATUS_LABELS = {
  DRAFT: "Draft",
  PENDING: "Pending",
  PUBLISHED: "Published",
  UNPUBLISHED: "Unpublished",
  REJECTED: "Rejected",
  CHANGES_REQUESTED: "Changes Requested",
};

const TYPE_LABELS = {
  FREE: "Free",
  PAID: "Paid",
};

export function normalizeCourse(c) {
  const instProf = c.instructor?.teacherProfile;
  return {
    id: c.id,
    title: c.title,
    description: c.description,
    category: c.category?.name || "General",
    categoryId: c.categoryId || null,
    type: TYPE_LABELS[c.type] || c.type || "Paid",
    price: Number(c.price || 0),
    hours: Number(c.durationHours ?? c.hours ?? 0),
    language: c.language || "English",
    thumbnailUrl: c.thumbnailUrl || "",
    institution: c.institution?.name || null,
    institutionId: c.institutionId || null,
    instructorId: c.instructorId,
    instructor: c.instructor?.name || "Unassigned",
    instructorDetails: c.instructor
      ? {
          id: c.instructor.id,
          userCode: c.instructor.userCode || "",
          name: c.instructor.name || "Unassigned",
          email: c.instructor.email || "",
          phone: c.instructor.phone || "",
          role: c.instructor.role || "",
          qualification: instProf?.qualification || "",
          specialization: instProf?.specialization || "",
          experienceYears: instProf?.experienceYears ?? 0,
          bio: instProf?.bio || "",
          institutionName: instProf?.institution?.name || "",
        }
      : null,
    status: STATUS_LABELS[c.status] || c.status || "Draft",
    rawStatus: c.status,
    reviewNote: c.reviewNote || "",
    createdAt: c.createdAt ? String(c.createdAt).slice(0, 10) : "",
    enrolled: c._count?.enrollments ?? 0,
    rating: 0,
    ratings: 0,
    learn: Array.isArray(c.learnOutcomes) ? c.learnOutcomes : [],
    modules: Array.isArray(c.modules)
      ? c.modules.map((m) => ({
          id: m.id,
          title: m.title,
          description: m.description || "",
          sortOrder: m.sortOrder ?? 0,
          lessons: Array.isArray(m.lessons)
            ? m.lessons.map((l) => ({
                id: l.id,
                title: l.title,
                type: l.type || "VIDEO",
                content: l.content || "",
                videoUrl: l.videoUrl || "",
                resourceUrl: l.resourceUrl || "",
                durationMinutes: Number(l.durationMinutes || 0),
                sortOrder: l.sortOrder ?? 0,
              }))
            : [],
        }))
      : [],
    moduleCount: c._count?.modules ?? (Array.isArray(c.modules) ? c.modules.length : 0),
    materials: Array.isArray(c.materials)
      ? c.materials.map((mat) => ({
          id: mat.id,
          courseId: mat.courseId,
          moduleId: mat.moduleId || null,
          name: mat.name,
          fileType: mat.fileType || "",
          fileUrl: mat.fileUrl || "",
        }))
      : [],
    quizzes: Array.isArray(c.quizzes)
      ? c.quizzes.map((q) => ({
          id: q.id,
          courseId: q.courseId,
          moduleId: q.moduleId || null,
          title: q.title,
          description: q.description || "",
          durationMinutes: Number(q.durationMinutes ?? 15),
          passingPercent: Number(q.passingPercent ?? 60),
          questionCount: Number(q.questionCount ?? q.questions?.length ?? 0),
          totalMarks: Number(q.totalMarks ?? 0),
          questions: Array.isArray(q.questions)
            ? q.questions.map((qq) => ({
                id: qq.id,
                question: qq.question,
                type: qq.type || "MCQ",
                options: Array.isArray(qq.options) ? qq.options : [],
                correctAnswer: qq.correctAnswer || "",
                marks: Number(qq.marks ?? 1),
                sortOrder: qq.sortOrder ?? 0,
              }))
            : [],
        }))
      : [],
    assignments: Array.isArray(c.assignments)
      ? c.assignments.map((a) => ({
          id: a.id,
          courseId: a.courseId,
          moduleId: a.moduleId || null,
          title: a.title,
          description: a.description || "",
          dueDate: a.dueDate ? String(a.dueDate).slice(0, 10) : "",
          points: Number(a.points ?? 20),
          attachmentUrl: a.attachmentUrl || "",
          questions: Array.isArray(a.questions) ? a.questions : [],
        }))
      : [],
    counts: c._count || {},
  };
}

export function CourseProvider({ children }) {
  const { user } = useAuth();
  const { liveTick } = useNotifications();
  const [courses, setCourses] = useState([]);
  const [pendingCourses, setPendingCourses] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refreshCourses = useCallback(async () => {
    if (!user || user.role !== "SUPER_ADMIN") {
      setCourses([]);
      setPendingCourses([]);
      setInstructors([]);
      setInstitutions([]);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const [coursesRes, pendingRes, instructorsRes, orgsRes] = await Promise.all([
        api.get("/superadmin/courses", { params: { limit: 100 } }),
        api.get("/superadmin/courses/pending", { params: { limit: 100 } }),
        api.get("/superadmin/instructors", { params: { limit: 100 } }),
        api.get("/superadmin/organizations", { params: { limit: 100 } }),
      ]);

      setCourses((coursesRes.data?.data || []).map(normalizeCourse));
      setPendingCourses((pendingRes.data?.data || []).map(normalizeCourse));
      setInstructors(
        (instructorsRes.data?.data || []).map((i) => ({
          id: i.id,
          name: i.name,
          email: i.email,
        }))
      );
      setInstitutions(
        (orgsRes.data?.data || []).map((o) => ({
          id: o.id,
          name: o.name,
        }))
      );
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load courses from database.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshCourses();
  }, [refreshCourses, liveTick]);

  const apiValue = useMemo(
    () => ({
      courses,
      pendingCourses,
      instructors,
      institutions,
      loading,
      error,
      refreshCourses,
      getCourse: (id) => pendingCourses.find((c) => c.id === id) || courses.find((c) => c.id === id),
      getCourseDetails: async (id) => {
        const res = await api.get(`/superadmin/courses/${id}`);
        return normalizeCourse(res.data?.data);
      },
      getEligibleInstructors: async (institutionId = "") => {
        const res = await api.get("/superadmin/courses/eligible-instructors", {
          params: institutionId ? { institutionId } : {},
        });
        return (res.data?.data || []).map((i) => ({
          id: i.id,
          name: i.name,
          email: i.email,
          role: i.role,
          specialization: i.teacherProfile?.specialization || "",
          institutionId: i.teacherProfile?.institutionId || null,
        }));
      },
      uploadCourseFile: async (file, kind = "document") => {
        const res = await api.post("/superadmin/courses/upload", file, {
          params: {
            fileName: file.name,
            mimeType: file.type || "application/octet-stream",
            kind,
          },
          headers: {
            "Content-Type": "application/octet-stream",
            "X-File-Name": encodeURIComponent(file.name),
            "X-File-Type": file.type || "application/octet-stream",
            "X-Upload-Kind": kind,
          },
          timeout: 120000,
        });
        return res.data?.data;
      },
      addCourse: async (d) => {
        const res = await api.post("/superadmin/courses", {
          title: d.title,
          description: d.description,
          category: d.category,
          type: String(d.type || "Paid").toUpperCase(),
          price: d.type === "Free" ? 0 : Number(d.price),
          durationHours: Number(d.hours),
          language: d.language || "English",
          thumbnailUrl: d.thumbnailUrl || null,
          institutionId: d.institutionId || null,
          instructorId: d.instructorId,
          modules: d.modules || [],
          materials: d.materials || [],
          assignments: d.assignments || [],
          quizzes: d.quizzes || [],
        });
        const created = normalizeCourse(res.data?.data);
        setCourses((list) => [created, ...list]);
        if (created.rawStatus === "PENDING") {
          setPendingCourses((list) => [created, ...list]);
        }
        return created;
      },
      updateCourse: async (id, d) => {
        const res = await api.put(`/superadmin/courses/${id}`, {
          title: d.title,
          description: d.description,
          category: d.category,
          type: String(d.type || "Paid").toUpperCase(),
          price: d.type === "Free" ? 0 : Number(d.price),
          durationHours: Number(d.hours),
          language: d.language || "English",
          thumbnailUrl: d.thumbnailUrl || null,
          institutionId: d.institutionId || null,
          instructorId: d.instructorId,
        });
        const updated = normalizeCourse(res.data?.data);
        setCourses((list) => list.map((c) => (c.id === id ? updated : c)));
        setPendingCourses((list) =>
          updated.rawStatus === "PENDING"
            ? list.map((c) => (c.id === id ? updated : c))
            : list.filter((c) => c.id !== id)
        );
        return updated;
      },
      deleteCourse: async (id) => {
        await api.delete(`/superadmin/courses/${id}`);
        setCourses((list) => list.filter((c) => c.id !== id));
        setPendingCourses((list) => list.filter((c) => c.id !== id));
      },
      approveCourse: async (id) => {
        const res = await api.patch(`/superadmin/courses/${id}/approve`);
        const updated = normalizeCourse(res.data?.data);
        setCourses((list) => list.map((c) => (c.id === id ? updated : c)));
        setPendingCourses((list) => list.filter((c) => c.id !== id));
        return updated;
      },
      setStatus: async (id, status, reviewNote = "") => {
        const normalized = String(status || "").toUpperCase();
        let res;
        if (normalized === "PUBLISHED" && reviewNote === "") {
          const current =
            pendingCourses.find((c) => c.id === id) || courses.find((c) => c.id === id);
          if (current?.status === "Pending") {
            res = await api.patch(`/superadmin/courses/${id}/approve`);
          } else {
            res = await api.patch(`/superadmin/courses/${id}/status`, { status: "PUBLISHED" });
          }
        } else if (normalized === "REJECTED") {
          res = await api.patch(`/superadmin/courses/${id}/reject`, { reason: reviewNote });
        } else if (normalized === "CHANGES_REQUESTED") {
          res = await api.patch(`/superadmin/courses/${id}/request-changes`, { reviewNote });
        } else {
          res = await api.patch(`/superadmin/courses/${id}/status`, { status: normalized });
        }
        const updated = normalizeCourse(res.data?.data);
        setCourses((list) => list.map((c) => (c.id === id ? updated : c)));
        if (updated.rawStatus === "PENDING") {
          setPendingCourses((list) => list.map((c) => (c.id === id ? updated : c)));
        } else {
          setPendingCourses((list) => list.filter((c) => c.id !== id));
        }
        return updated;
      },
    }),
    [courses, pendingCourses, instructors, institutions, loading, error, refreshCourses]
  );

  return <CourseContext.Provider value={apiValue}>{children}</CourseContext.Provider>;
}

export function useCourses() {
  const ctx = useContext(CourseContext);
  if (!ctx) throw new Error("useCourses must be used inside <CourseProvider>");
  return ctx;
}
