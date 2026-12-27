import api from "./api";

export const learnerApi = {
  getDashboard: () => api.get("/learner/dashboard").then((r) => r.data),

  exploreCourses: (params = {}) =>
    api.get("/learner/explore", { params }).then((r) => r.data),
  getCourseDetail: (courseId) =>
    api.get(`/learner/courses/${courseId}`).then((r) => r.data),
  enrollInCourse: (courseId, paymentMethod = "CARD") =>
    api.post(`/learner/courses/${courseId}/enroll`, { paymentMethod }).then((r) => r.data),
  upsertReview: (courseId, payload) =>
    api.post(`/learner/courses/${courseId}/reviews`, payload).then((r) => r.data),

  listMyEnrollments: (params = {}) =>
    api.get("/learner/enrollments", { params }).then((r) => r.data),
  toggleLessonProgress: (enrollmentId, lessonId, isCompleted) =>
    api
      .patch(`/learner/enrollments/${enrollmentId}/lessons/${lessonId}`, { isCompleted })
      .then((r) => r.data),

  listCertificates: () =>
    api.get("/learner/certificates").then((r) => r.data),

  getNotifications: () =>
    api.get("/learner/notifications").then((r) => r.data),
  markNotificationRead: (notificationId) =>
    api.patch(`/learner/notifications/${notificationId}/read`).then((r) => r.data),
  markAllNotificationsRead: () =>
    api.patch("/learner/notifications/read-all").then((r) => r.data),

  listAssignments: () =>
    api.get("/learner/assignments").then((r) => r.data),
  submitAssignment: (assignmentId, payload) =>
    api.post(`/learner/assignments/${assignmentId}/submit`, payload).then((r) => r.data),

  listQuizzes: () =>
    api.get("/learner/quizzes").then((r) => r.data),
  submitQuizAttempt: (quizId, answers) =>
    api.post(`/learner/quizzes/${quizId}/attempts`, { answers }).then((r) => r.data),

  listLiveSessions: () =>
    api.get("/learner/live-sessions").then((r) => r.data),

  listCourseDiscussions: (courseId) =>
    api.get(`/learner/courses/${courseId}/discussions`).then((r) => r.data),
  createCourseDiscussion: (courseId, payload) =>
    api.post(`/learner/courses/${courseId}/discussions`, payload).then((r) => r.data),
  replyDiscussion: (discussionId, body) =>
    api.post(`/learner/discussions/${discussionId}/replies`, { body }).then((r) => r.data),

  listWishlist: () =>
    api.get("/learner/wishlist").then((r) => r.data),
  toggleWishlist: (courseId) =>
    api.post(`/learner/wishlist/${courseId}`).then((r) => r.data),

  getHistory: () =>
    api.get("/learner/history").then((r) => r.data),
  listPayments: () =>
    api.get("/learner/payments").then((r) => r.data),
};
