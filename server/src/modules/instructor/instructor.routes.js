import express, { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";
import {
  addMaterialController,
  addQuizQuestionController,
  createAnnouncementController,
  createAssignmentController,
  createCourseController,
  createLessonController,
  createLiveSessionController,
  createModuleController,
  createQuizController,
  deleteAssignmentController,
  deleteCourseController,
  deleteLessonController,
  deleteLiveSessionController,
  deleteMaterialController,
  deleteModuleController,
  deleteQuizController,
  deleteQuizQuestionController,
  getCourseDetailController,
  getDashboardController,
  getEarningsController,
  getNotificationsController,
  getReviewsController,
  getTransactionsController,
  getSupportReportController,
  gradeSubmissionController,
  issueCertificateController,
  listAnnouncementsController,
  listAssignmentsController,
  listCertificatesController,
  listCoursesController,
  listDiscussionsController,
  listLearnersController,
  listLiveSessionsController,
  listQuizzesController,
  listSupportReportsController,
  markNotificationReadController,
  replyDiscussionController,
  resolveDiscussionController,
  streamNotificationsController,
  submitForReviewController,
  submitSupportReportController,
  updateAssignmentController,
  updateCourseController,
  updateLessonController,
  updateLiveSessionStatusController,
  updateMaterialController,
  updateModuleController,
  updateQuizController,
  updateQuizQuestionController,
  uploadCourseFileController,
  uploadSupportFileController,
} from "./instructor.controller.js";

const router = Router();

router.use(authenticate, authorize("INSTRUCTOR"));

router.get("/dashboard", getDashboardController);

router.get("/courses", listCoursesController);
router.post("/courses", createCourseController);
router.post(
  "/courses/upload",
  express.raw({
    type: ["application/octet-stream", "image/*", "video/*", "application/pdf", "application/*"],
    limit: "150mb",
  }),
  uploadCourseFileController
);
router.get("/courses/:courseId", getCourseDetailController);
router.patch("/courses/:courseId", updateCourseController);
router.delete("/courses/:courseId", deleteCourseController);
router.post("/courses/:courseId/submit-review", submitForReviewController);
router.post("/courses/:courseId/materials", addMaterialController);
router.patch("/materials/:materialId", updateMaterialController);
router.delete("/materials/:materialId", deleteMaterialController);
router.post("/courses/:courseId/modules", createModuleController);
router.post("/courses/:courseId/announcements", createAnnouncementController);
router.post("/courses/:courseId/certificates", issueCertificateController);

router.patch("/modules/:moduleId", updateModuleController);
router.delete("/modules/:moduleId", deleteModuleController);
router.post("/modules/:moduleId/lessons", createLessonController);

router.patch("/lessons/:lessonId", updateLessonController);
router.delete("/lessons/:lessonId", deleteLessonController);

router.get("/learners", listLearnersController);
router.get("/reviews", getReviewsController);
router.get("/earnings", getEarningsController);
router.get("/transactions", getTransactionsController);
router.get("/announcements", listAnnouncementsController);

router.get("/notifications", getNotificationsController);
router.get("/notifications/stream", streamNotificationsController);
router.patch("/notifications/:id/read", markNotificationReadController);

router.get("/assignments", listAssignmentsController);
router.post("/assignments", createAssignmentController);
router.patch("/assignments/:assignmentId", updateAssignmentController);
router.delete("/assignments/:assignmentId", deleteAssignmentController);
router.patch("/submissions/:submissionId/grade", gradeSubmissionController);

router.get("/quizzes", listQuizzesController);
router.post("/quizzes", createQuizController);
router.patch("/quizzes/:quizId", updateQuizController);
router.delete("/quizzes/:quizId", deleteQuizController);
router.post("/quizzes/:quizId/questions", addQuizQuestionController);
router.patch("/quiz-questions/:questionId", updateQuizQuestionController);
router.delete("/quiz-questions/:questionId", deleteQuizQuestionController);

router.get("/live-sessions", listLiveSessionsController);
router.post("/live-sessions", createLiveSessionController);
router.patch("/live-sessions/:sessionId/status", updateLiveSessionStatusController);
router.delete("/live-sessions/:sessionId", deleteLiveSessionController);

router.get("/discussions", listDiscussionsController);
router.post("/discussions/:discussionId/replies", replyDiscussionController);
router.patch("/discussions/:discussionId/resolve", resolveDiscussionController);

router.get("/certificates", listCertificatesController);

router.get("/support", listSupportReportsController);
router.post("/support", submitSupportReportController);
router.post(
  "/support/upload",
  express.raw({
    type: ["application/octet-stream", "image/*", "video/*", "application/pdf", "text/*", "application/*"],
    limit: "30mb",
  }),
  uploadSupportFileController
);
router.get("/support/:reportId", getSupportReportController);

export default router;
