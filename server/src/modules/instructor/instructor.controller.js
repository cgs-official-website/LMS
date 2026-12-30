import * as instructorService from "./instructor.service.js";
import { subscribeRecipientNotifications } from "../superadmin/notifications/notifications.service.js";

export async function getDashboardController(req, res, next) {
  try {
    const data = await instructorService.getInstructorDashboard(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listCoursesController(req, res, next) {
  try {
    const data = await instructorService.listCourses(req.user.id, req.query);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function createCourseController(req, res, next) {
  try {
    const data = await instructorService.createCourse(req.user.id, req.body || {});
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getCourseDetailController(req, res, next) {
  try {
    const data = await instructorService.getCourseDetail(req.user.id, req.params.courseId);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function updateCourseController(req, res, next) {
  try {
    const data = await instructorService.updateCourse(req.user.id, req.params.courseId, req.body || {});
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function deleteCourseController(req, res, next) {
  try {
    const data = await instructorService.deleteCourse(req.user.id, req.params.courseId);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function submitForReviewController(req, res, next) {
  try {
    const data = await instructorService.submitCourseForReview(req.user.id, req.params.courseId);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function uploadCourseFileController(req, res, next) {
  try {
    const fileName = req.headers["x-file-name"]
      ? decodeURIComponent(String(req.headers["x-file-name"]))
      : req.query.fileName || req.body?.fileName;
    const mimeType =
      req.headers["x-file-type"] ||
      req.query.mimeType ||
      req.body?.mimeType ||
      req.headers["content-type"];
    const kind = req.headers["x-upload-kind"] || req.query.kind || req.body?.kind || "document";
    const courseId = req.headers["x-course-id"] || req.query.courseId || req.body?.courseId;

    let buffer;
    if (Buffer.isBuffer(req.body)) {
      buffer = req.body;
    } else if (req.body?.fileData) {
      const rawData = String(req.body.fileData);
      const base64Part = rawData.includes(",") ? rawData.split(",").pop() : rawData;
      buffer = Buffer.from(base64Part, "base64");
    }

    const data = await instructorService.uploadInstructorCourseFile(req.user.id, {
      courseId,
      fileName,
      mimeType,
      kind,
      buffer,
    });
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function addMaterialController(req, res, next) {
  try {
    const data = await instructorService.createMaterial(req.user.id, req.params.courseId, req.body || {});
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function deleteMaterialController(req, res, next) {
  try {
    const data = await instructorService.deleteMaterial(req.user.id, req.params.materialId);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function createModuleController(req, res, next) {
  try {
    const data = await instructorService.createModule(req.user.id, req.params.courseId, req.body || {});
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function updateModuleController(req, res, next) {
  try {
    const data = await instructorService.updateModule(req.user.id, req.params.moduleId, req.body || {});
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function deleteModuleController(req, res, next) {
  try {
    const data = await instructorService.deleteModule(req.user.id, req.params.moduleId);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function createLessonController(req, res, next) {
  try {
    const data = await instructorService.createLesson(req.user.id, req.params.moduleId, req.body || {});
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function updateLessonController(req, res, next) {
  try {
    const data = await instructorService.updateLesson(req.user.id, req.params.lessonId, req.body || {});
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function deleteLessonController(req, res, next) {
  try {
    const data = await instructorService.deleteLesson(req.user.id, req.params.lessonId);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listLearnersController(req, res, next) {
  try {
    const data = await instructorService.listLearners(req.user.id, req.query);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getReviewsController(req, res, next) {
  try {
    const data = await instructorService.getReviews(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getEarningsController(req, res, next) {
  try {
    const data = await instructorService.getEarnings(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getTransactionsController(req, res, next) {
  try {
    const data = await instructorService.getTransactions(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listAnnouncementsController(req, res, next) {
  try {
    const data = await instructorService.listAnnouncements(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function createAnnouncementController(req, res, next) {
  try {
    const data = await instructorService.createAnnouncement(req.user.id, req.params.courseId, req.body || {});
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getNotificationsController(req, res, next) {
  try {
    const data = await instructorService.getNotifications(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function streamNotificationsController(req, res, next) {
  try {
    const recipientId = req.user.id;
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const writeEvent = (eventName, payload) => {
      res.write(`event: ${eventName}\n`);
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    const initial = await instructorService.getNotifications(recipientId);
    writeEvent("init", {
      unreadCount: initial.unreadCount,
      items: initial.notifications,
    });

    const unsubscribe = subscribeRecipientNotifications(recipientId, (msg) => {
      writeEvent(msg.event || "notification", msg.data || {});
    });

    const heartbeat = setInterval(() => {
      res.write(": keep-alive\n\n");
    }, 25000);

    req.on("close", () => {
      clearInterval(heartbeat);
      unsubscribe();
      res.end();
    });
  } catch (error) {
    return next(error);
  }
}

export async function markNotificationReadController(req, res, next) {
  try {
    const data = await instructorService.markNotificationRead(req.user.id, req.params.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listAssignmentsController(req, res, next) {
  try {
    const data = await instructorService.listAssignments(req.user.id, req.query);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function createAssignmentController(req, res, next) {
  try {
    const data = await instructorService.createAssignment(req.user.id, req.body || {});
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function deleteAssignmentController(req, res, next) {
  try {
    const data = await instructorService.deleteAssignment(req.user.id, req.params.assignmentId);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function gradeSubmissionController(req, res, next) {
  try {
    const data = await instructorService.gradeSubmission(req.user.id, req.params.submissionId, req.body || {});
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listQuizzesController(req, res, next) {
  try {
    const data = await instructorService.listQuizzes(req.user.id, req.query);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function createQuizController(req, res, next) {
  try {
    const data = await instructorService.createQuiz(req.user.id, req.body || {});
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function deleteQuizController(req, res, next) {
  try {
    const data = await instructorService.deleteQuiz(req.user.id, req.params.quizId);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function addQuizQuestionController(req, res, next) {
  try {
    const data = await instructorService.addQuizQuestion(req.user.id, req.params.quizId, req.body || {});
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function deleteQuizQuestionController(req, res, next) {
  try {
    const data = await instructorService.deleteQuizQuestion(req.user.id, req.params.questionId);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listLiveSessionsController(req, res, next) {
  try {
    const data = await instructorService.listLiveSessions(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function createLiveSessionController(req, res, next) {
  try {
    const data = await instructorService.createLiveSession(req.user.id, req.body || {});
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function updateLiveSessionStatusController(req, res, next) {
  try {
    const data = await instructorService.updateLiveSessionStatus(
      req.user.id,
      req.params.sessionId,
      req.body?.status
    );
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function deleteLiveSessionController(req, res, next) {
  try {
    const data = await instructorService.deleteLiveSession(req.user.id, req.params.sessionId);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listDiscussionsController(req, res, next) {
  try {
    const data = await instructorService.listDiscussions(req.user.id, req.query);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function replyDiscussionController(req, res, next) {
  try {
    const data = await instructorService.replyDiscussion(req.user.id, req.params.discussionId, req.body?.body);
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function resolveDiscussionController(req, res, next) {
  try {
    const data = await instructorService.resolveDiscussion(
      req.user.id,
      req.params.discussionId,
      req.body?.isResolved
    );
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function listCertificatesController(req, res, next) {
  try {
    const data = await instructorService.listCertificates(req.user.id);
    return res.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function issueCertificateController(req, res, next) {
  try {
    const data = await instructorService.issueCertificate(
      req.user.id,
      req.params.courseId,
      req.body?.learnerId
    );
    return res.status(201).json(data);
  } catch (error) {
    return next(error);
  }
}
