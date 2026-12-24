import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";

import * as controller from "./courses.controller.js";

const router = Router();

router.use(authenticate);

router.get(
  "/teacher/assigned-classes",
  authorize("TEACHER"),
  controller.getAssignedClasses
);

router.get(
  "/teacher/courses",
  authorize("TEACHER"),
  controller.listCourses
);

router.post(
  "/teacher/courses",
  authorize("TEACHER"),
  controller.createCourse
);

router.put(
  "/teacher/courses/:id",
  authorize("TEACHER"),
  controller.updateCourse
);

router.post(
  "/teacher/courses/:id/chapters",
  authorize("TEACHER"),
  controller.addChapter
);

router.post(
  "/teacher/chapters/:chapterId/lessons",
  authorize("TEACHER"),
  controller.addLesson
);

router.post(
  "/teacher/lessons/:lessonId/materials",
  authorize("TEACHER"),
  controller.addMaterial
);

router.patch(
  "/teacher/courses/:id/publish",
  authorize("TEACHER"),
  controller.publishCourse
);

router.delete(
  "/teacher/courses/:id",
  authorize("TEACHER"),
  controller.deleteCourse
);

router.get(
  "/student/courses",
  authorize("STUDENT"),
  controller.studentCourses
);

export default router;