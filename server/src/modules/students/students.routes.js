import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";
import {
  dashboardController,
  coursesController,
  getProfileController,
  updateProfileController,
} from "./students.controller.js";
import * as content from "../content/content.controller.js";
import * as lessons from "../lessons/lessons.controller.js";
import * as assignments from "../assignments/assignments.controller.js";
import * as assessments from "../assessments/assessments.controller.js";
import { getStudentAttendance } from "./attendance.js";
import * as liveClasses from "../live-classes/liveClasses.controller.js";
import * as studentResources from "../resources/resources.controller.js";
import * as revisions from "../revisions/revisions.controller.js";
import * as mistakes from "../mistakes/mistakes.controller.js";
import * as ai from "../ai/ai.controller.js";
import sponsoredCoursesRoutes from "./sponsored-courses.routes.js";
import { listStudentAcademicCourses } from "../teachers/courses.js";

const router = Router();

router.use(authenticate, authorize("STUDENT"));

router.get("/dashboard", dashboardController);
router.get("/courses", coursesController);
router.get("/profile", getProfileController);
router.put("/profile", updateProfileController);

router.get("/lessons", lessons.studentListLessons);

router.patch(
  "/lessons/:id/complete",
  lessons.studentCompleteLesson
);
// STUDENT ASSIGNMENTS

router.get(
  "/assignments",
  assignments.studentListAssignments
);

router.post(
  "/assignments/:id/submit",
  assignments.studentSubmitAssignment
);

// STUDENT ASSESSMENTS

router.get(
  "/assessments",
  assessments.studentListAssessments
);

router.post(
  "/assessments/:id/start",
  assessments.studentStartAssessment
);

router.post(
  "/assessments/attempts/:attemptId/submit",
  assessments.studentSubmitAssessment
);

router.get(
  "/assessments/results",
  assessments.studentAssessmentResults
);
router.get("/attendance", getStudentAttendance);
// LIVE CLASSES

router.get("/live-classes", liveClasses.studentListLiveClasses);

router.get(
  "/live-classes/:id/room",
  liveClasses.studentGetLiveRoom
);

router.post(
  "/live-classes/:id/join",
  liveClasses.studentJoinLiveClass
);

router.post(
  "/live-classes/:id/leave",
  liveClasses.studentLeaveLiveClass
);
// STUDENT LEARNING RESOURCES

router.get(
  "/resources",
  studentResources.listStudentResources
);

router.get(
  "/resources/:id/download",
  studentResources.downloadStudentResource
);
// STUDENT REVISION REMINDERS

router.get(
  "/revisions",
  revisions.getStudentRevisionTasks
);

router.get(
  "/revisions/:id",
  revisions.getRevisionQuiz
);

router.post(
  "/revisions/:id/submit",
  revisions.submitRevisionQuiz
);
// STUDENT MISTAKE NOTEBOOK

router.get(
  "/mistakes",
  mistakes.getMistakes
);

router.get(
  "/mistakes/:id",
  mistakes.getMistakeDetails
);

router.patch(
  "/mistakes/:id/category",
  mistakes.updateMistakeCategory
);

router.post(
  "/mistakes/:id/practice",
  mistakes.practiceMistake
);
// STUDENT AI LEARNING ASSISTANT

router.post(
  "/ai/chat",
  ai.studentChat
);
router.get(
  "/academic-courses",
  listStudentAcademicCourses
);
router.use(authenticate, authorize("STUDENT"));
router.use(
  "/sponsored-courses",
  sponsoredCoursesRoutes
);

export default router;