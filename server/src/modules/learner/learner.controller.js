import * as learnerService from "./learner.service.js";

export async function getDashboardController(req, res, next) {
  try {
    const data = await learnerService.getLearnerDashboard(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function exploreCoursesController(req, res, next) {
  try {
    const data = await learnerService.exploreCourses(req.user.id, req.query);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getCourseDetailController(req, res, next) {
  try {
    const data = await learnerService.getCourseDetail(req.user.id, req.params.courseId);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function enrollInCourseController(req, res, next) {
  try {
    const data = await learnerService.enrollInCourse(req.user.id, req.params.courseId, req.body || {});
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function upsertReviewController(req, res, next) {
  try {
    const data = await learnerService.upsertCourseReview(req.user.id, req.params.courseId, req.body || {});
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listMyEnrollmentsController(req, res, next) {
  try {
    const data = await learnerService.listMyEnrollments(req.user.id, req.query);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function toggleLessonProgressController(req, res, next) {
  try {
    const data = await learnerService.toggleLessonProgress(
      req.user.id,
      req.params.enrollmentId,
      req.params.lessonId,
      req.body?.isCompleted ?? true
    );
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listCertificatesController(req, res, next) {
  try {
    const data = await learnerService.listCertificates(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getNotificationsController(req, res, next) {
  try {
    const data = await learnerService.getNotifications(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function markNotificationReadController(req, res, next) {
  try {
    const data = await learnerService.markNotificationRead(req.user.id, req.params.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function markAllNotificationsReadController(req, res, next) {
  try {
    const data = await learnerService.markAllNotificationsRead(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listAssignmentsController(req, res, next) {
  try {
    const data = await learnerService.listAssignments(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function submitAssignmentController(req, res, next) {
  try {
    const data = await learnerService.submitAssignment(req.user.id, req.params.assignmentId, req.body || {});
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listQuizzesController(req, res, next) {
  try {
    const data = await learnerService.listQuizzes(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function submitQuizAttemptController(req, res, next) {
  try {
    const data = await learnerService.submitQuizAttempt(
      req.user.id,
      req.params.quizId,
      req.body?.answers || {}
    );
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listLiveSessionsController(req, res, next) {
  try {
    const data = await learnerService.listLiveSessions(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listCourseDiscussionsController(req, res, next) {
  try {
    const data = await learnerService.listCourseDiscussions(req.user.id, req.params.courseId);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function createCourseDiscussionController(req, res, next) {
  try {
    const data = await learnerService.createCourseDiscussion(req.user.id, req.params.courseId, req.body || {});
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function replyDiscussionController(req, res, next) {
  try {
    const data = await learnerService.replyDiscussion(req.user.id, req.params.discussionId, req.body?.body);
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listWishlistController(req, res, next) {
  try {
    const data = await learnerService.listWishlist(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function toggleWishlistController(req, res, next) {
  try {
    const data = await learnerService.toggleWishlist(req.user.id, req.params.courseId);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getHistoryController(req, res, next) {
  try {
    const data = await learnerService.getHistory(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listPaymentsController(req, res, next) {
  try {
    const data = await learnerService.listPayments(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}
