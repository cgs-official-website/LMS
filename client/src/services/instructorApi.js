import api from "./api";

export const instructorApi = {
  getDashboard: () => api.get("/instructor/dashboard").then((r) => r.data),

  listCourses: (params = {}) =>
    api.get("/instructor/courses", { params }).then((r) => r.data),
  createCourse: (payload) =>
    api.post("/instructor/courses", payload).then((r) => r.data),
  getCourseDetail: (courseId) =>
    api.get(`/instructor/courses/${courseId}`).then((r) => r.data),
  updateCourse: (courseId, payload) =>
    api.patch(`/instructor/courses/${courseId}`, payload).then((r) => r.data),
  deleteCourse: (courseId) =>
    api.delete(`/instructor/courses/${courseId}`).then((r) => r.data),

  uploadCourseFile: (file, kind = "document", courseId = "", onProgress = null) =>
    api
      .post("/instructor/courses/upload", file, {
        params: {
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
          kind,
          ...(courseId ? { courseId } : {}),
        },
        headers: {
          "Content-Type": "application/octet-stream",
          "X-File-Name": encodeURIComponent(file.name),
          "X-File-Type": file.type || "application/octet-stream",
          "X-Upload-Kind": kind,
          ...(courseId ? { "X-Course-Id": courseId } : {}),
        },
        onUploadProgress: (evt) => {
          if (typeof onProgress === "function") {
            const total = evt.total || file.size || 0;
            const pct = total > 0 ? Math.min(100, Math.round((evt.loaded * 100) / total)) : 0;
            onProgress(pct);
          }
        },
        timeout: 180000,
      })
      .then((r) => r.data),

  previewUploadedFile: (fileUrl) => {
    const match = String(fileUrl || "").match(/\/course-files\/([^/?#]+)/i);
    if (!match) return Promise.resolve(null);
    return api.get(`/public/course-files/${match[1]}/preview`).then((r) => r.data);
  },

  addMaterial: (courseId, payload) =>
    api.post(`/instructor/courses/${courseId}/materials`, payload).then((r) => r.data),
  updateMaterial: (materialId, payload) =>
    api.patch(`/instructor/materials/${materialId}`, payload).then((r) => r.data),
  deleteMaterial: (materialId) =>
    api.delete(`/instructor/materials/${materialId}`).then((r) => r.data),

  createModule: (courseId, payload) =>
    api.post(`/instructor/courses/${courseId}/modules`, payload).then((r) => r.data),
  updateModule: (moduleId, payload) =>
    api.patch(`/instructor/modules/${moduleId}`, payload).then((r) => r.data),
  deleteModule: (moduleId) =>
    api.delete(`/instructor/modules/${moduleId}`).then((r) => r.data),

  createLesson: (moduleId, payload) =>
    api.post(`/instructor/modules/${moduleId}/lessons`, payload).then((r) => r.data),
  updateLesson: (lessonId, payload) =>
    api.patch(`/instructor/lessons/${lessonId}`, payload).then((r) => r.data),
  deleteLesson: (lessonId) =>
    api.delete(`/instructor/lessons/${lessonId}`).then((r) => r.data),

  listLearners: (params = {}) =>
    api.get("/instructor/learners", { params }).then((r) => r.data),
  getReviews: () => api.get("/instructor/reviews").then((r) => r.data),
  getEarnings: () => api.get("/instructor/earnings").then((r) => r.data),

  listAnnouncements: () =>
    api.get("/instructor/announcements").then((r) => r.data),
  createAnnouncement: (courseId, payload) =>
    api.post(`/instructor/courses/${courseId}/announcements`, payload).then((r) => r.data),

  getNotifications: () =>
    api.get("/instructor/notifications").then((r) => r.data),
  markNotificationRead: (notificationId) =>
    api.patch(`/instructor/notifications/${notificationId}/read`).then((r) => r.data),

  submitForReview: (courseId, payload = {}) =>
    api.post(`/instructor/courses/${courseId}/submit-review`, payload).then((r) => r.data),

  listAssignments: (params = {}) =>
    api.get("/instructor/assignments", { params }).then((r) => r.data),
  createAssignment: (payload) =>
    api.post("/instructor/assignments", payload).then((r) => r.data),
  updateAssignment: (assignmentId, payload) =>
    api.patch(`/instructor/assignments/${assignmentId}`, payload).then((r) => r.data),
  deleteAssignment: (assignmentId) =>
    api.delete(`/instructor/assignments/${assignmentId}`).then((r) => r.data),
  gradeSubmission: (submissionId, payload) =>
    api.patch(`/instructor/submissions/${submissionId}/grade`, payload).then((r) => r.data),

  listQuizzes: (params = {}) =>
    api.get("/instructor/quizzes", { params }).then((r) => r.data),
  createQuiz: (payload) =>
    api.post("/instructor/quizzes", payload).then((r) => r.data),
  updateQuiz: (quizId, payload) =>
    api.patch(`/instructor/quizzes/${quizId}`, payload).then((r) => r.data),
  deleteQuiz: (quizId) =>
    api.delete(`/instructor/quizzes/${quizId}`).then((r) => r.data),
  addQuizQuestion: (quizId, payload) =>
    api.post(`/instructor/quizzes/${quizId}/questions`, payload).then((r) => r.data),
  updateQuizQuestion: (questionId, payload) =>
    api.patch(`/instructor/quiz-questions/${questionId}`, payload).then((r) => r.data),
  deleteQuizQuestion: (questionId) =>
    api.delete(`/instructor/quiz-questions/${questionId}`).then((r) => r.data),

  listLiveSessions: () =>
    api.get("/instructor/live-sessions").then((r) => r.data),
  createLiveSession: (payload) =>
    api.post("/instructor/live-sessions", payload).then((r) => r.data),
  updateLiveSessionStatus: (sessionId, status) =>
    api.patch(`/instructor/live-sessions/${sessionId}/status`, { status }).then((r) => r.data),
  deleteLiveSession: (sessionId) =>
    api.delete(`/instructor/live-sessions/${sessionId}`).then((r) => r.data),

  listDiscussions: (params = {}) =>
    api.get("/instructor/discussions", { params }).then((r) => r.data),
  replyDiscussion: (discussionId, body) =>
    api.post(`/instructor/discussions/${discussionId}/replies`, { body }).then((r) => r.data),
  resolveDiscussion: (discussionId, isResolved) =>
    api.patch(`/instructor/discussions/${discussionId}/resolve`, { isResolved }).then((r) => r.data),

  listCertificates: () =>
    api.get("/instructor/certificates").then((r) => r.data),
  issueCertificate: (courseId, learnerId) =>
    api.post(`/instructor/courses/${courseId}/certificates`, { learnerId }).then((r) => r.data),
  getTransactions: () =>
    api.get("/instructor/transactions").then((r) => r.data),

  listSupportReports: () =>
    api.get("/instructor/support").then((r) => r.data?.data || []),
  getSupportReport: (reportId) =>
    api.get(`/instructor/support/${reportId}`).then((r) => r.data?.data),
  submitSupportReport: (payload) =>
    api.post("/instructor/support", payload).then((r) => r.data),
  uploadSupportFile: (file, onUploadProgress) =>
    api
      .post("/instructor/support/upload", file, {
        params: {
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
        },
        headers: {
          "Content-Type": "application/octet-stream",
          "X-File-Name": encodeURIComponent(file.name),
          "X-File-Type": file.type || "application/octet-stream",
        },
        timeout: 120000,
        onUploadProgress: (evt) => {
          if (typeof onUploadProgress === "function" && evt?.total) {
            onUploadProgress(Math.min(100, Math.round((evt.loaded * 100) / evt.total)));
          }
        },
      })
      .then((r) => r.data?.data),
};
