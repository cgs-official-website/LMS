import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";
import {
  createCourseDiscussionController,
  enrollInCourseController,
  exploreCoursesController,
  getCourseDetailController,
  getDashboardController,
  getHistoryController,
  getNotificationsController,
  listAssignmentsController,
  listCertificatesController,
  listCourseDiscussionsController,
  listLiveSessionsController,
  listMyEnrollmentsController,
  listPaymentsController,
  listQuizzesController,
  listWishlistController,
  markAllNotificationsReadController,
  markNotificationReadController,
  replyDiscussionController,
  submitAssignmentController,
  submitQuizAttemptController,
  toggleLessonProgressController,
  toggleWishlistController,
  upsertReviewController,
} from "./learner.controller.js";

const router = Router();

router.use(authenticate, authorize("INDIVIDUAL_LEARNER"));

router.get("/dashboard", getDashboardController);
router.get("/explore", exploreCoursesController);
router.get("/courses/:courseId", getCourseDetailController);
router.post("/courses/:courseId/enroll", enrollInCourseController);
router.post("/courses/:courseId/reviews", upsertReviewController);
router.get("/courses/:courseId/discussions", listCourseDiscussionsController);
router.post("/courses/:courseId/discussions", createCourseDiscussionController);
router.post("/discussions/:discussionId/replies", replyDiscussionController);

router.get("/enrollments", listMyEnrollmentsController);
router.patch("/enrollments/:enrollmentId/lessons/:lessonId", toggleLessonProgressController);

router.get("/certificates", listCertificatesController);
router.get("/notifications", getNotificationsController);
router.patch("/notifications/read-all", markAllNotificationsReadController);
router.patch("/notifications/:id/read", markNotificationReadController);

router.get("/assignments", listAssignmentsController);
router.post("/assignments/:assignmentId/submit", submitAssignmentController);

router.get("/quizzes", listQuizzesController);
router.post("/quizzes/:quizId/attempts", submitQuizAttemptController);

router.get("/live-sessions", listLiveSessionsController);

router.get("/wishlist", listWishlistController);
router.post("/wishlist/:courseId", toggleWishlistController);

router.get("/history", getHistoryController);
router.get("/payments", listPaymentsController);

export default router;
