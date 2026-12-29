import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";
import {
  dashboardController,
  classesController,
  studentsController,
  getProfileController,
  updateProfileController,
  todayScheduleController,
} from "./teachers.controller.js";
import { gradebookController } from "./gradebook.js";
import { getAttendance, saveAttendance } from "./attendance.js";
import { getRemedial, addRemedial, completeRemedial } from "./remedial.js";
import { listTimetable, addPeriod, deletePeriod } from "./timetable.js";
import { getCatchUp, sendCatchUp } from "./catchup.js";
import { performanceController, notifyController } from "./performance.js";
import {
  listAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
} from "./announcements.js";
import * as lessons from "../lessons/lessons.controller.js";
import * as assignments from "../assignments/assignments.controller.js";
import { uploadCourseFile } from "../../middleware/courseUploadMiddleware.js";
import * as courses from "./courses.js";
import * as liveClasses from "../live-classes/liveClasses.controller.js";
import { analyticsController } from "./analytics/analytics.controller.js";
import {
  getSettingsController,
  updatePreferencesController,
  changePasswordController,
} from "./settings.controller.js";
import { requireTeaching } from "../../middleware/teacherPermission.js";
import sponsoredCoursesRoutes from "./sponsored-courses.routes.js";
import { getTeacherModuleAccess } from "./teacher-module-access.js";
import { requireTeacherModule } from "../../middleware/requireTeacherModule.js";

const router = Router();

router.use(authenticate, authorize("TEACHER"));

router.get("/module-access", getTeacherModuleAccess);

// Institution-level module gates (registered ONCE before protected routes).
router.use("/courses", requireTeacherModule("createCourse"));
router.use("/course-files", requireTeacherModule("createCourse"));
router.use("/lessons", requireTeacherModule("createCourse"));
router.use("/assignments", requireTeacherModule("assessments"));
router.use("/gradebook", requireTeacherModule("gradebook"));
router.use("/attendance", requireTeacherModule("attendance"));
router.use("/live-classes", requireTeacherModule("liveClasses"));
router.use("/analytics", requireTeacherModule("analytics"));
router.use("/performance", requireTeacherModule("performance"));

// Core teacher routes
router.get("/dashboard", dashboardController);
router.get("/schedule/today", todayScheduleController);
router.get("/classes", classesController);
router.get("/students", studentsController);
router.get("/profile", getProfileController);
router.put("/profile", updateProfileController);

// Lesson management
router.get("/lessons", lessons.teacherListLessons);
router.post("/lessons", lessons.teacherCreateLesson);
router.put("/lessons/:id", lessons.teacherUpdateLesson);
router.delete("/lessons/:id", lessons.teacherDeleteLesson);

// Assignment management
router.get("/assignments", assignments.teacherListAssignments);
router.post("/assignments", assignments.teacherCreateAssignment);
router.put("/assignments/:id", assignments.teacherUpdateAssignment);
router.delete("/assignments/:id", assignments.teacherDeleteAssignment);
router.get("/assignments/:id/submissions", assignments.teacherListSubmissions);
router.patch(
  "/submissions/:submissionId/grade",
  assignments.teacherGradeSubmission
);

// Teaching-scoped academic modules (per-class/subject permission checks)
router.get(
  "/gradebook/:teachingId",
  requireTeaching("marks", "view"),
  gradebookController
);
router.get(
  "/attendance/:teachingId",
  requireTeaching("attendance", "view"),
  getAttendance
);
router.put(
  "/attendance/:teachingId",
  requireTeaching("attendance", "edit"),
  saveAttendance
);
router.get(
  "/remedial/:teachingId",
  requireTeaching("marks", "view"),
  getRemedial
);
router.post(
  "/remedial/:teachingId",
  requireTeaching("marks", "add"),
  addRemedial
);
router.patch("/remedial-tasks/:id", completeRemedial);

// Timetable
router.get("/timetable", listTimetable);
router.post("/timetable", addPeriod);
router.delete("/timetable/:id", deletePeriod);

// Catch-up, performance, and announcements
router.get(
  "/catch-up/:teachingId",
  requireTeaching("attendance", "view"),
  getCatchUp
);
router.post(
  "/catch-up/:teachingId",
  requireTeaching("announcements", "add"),
  sendCatchUp
);
router.get(
  "/performance/:teachingId",
  requireTeaching("marks", "view"),
  performanceController
);
router.post(
  "/performance/:teachingId/notify",
  requireTeaching("announcements", "add"),
  notifyController
);
router.get(
  "/announcements/:teachingId",
  requireTeaching("announcements", "view"),
  listAnnouncements
);
router.post(
  "/announcements/:teachingId",
  requireTeaching("announcements", "add"),
  createAnnouncement
);
router.delete("/announcements/:id", deleteAnnouncement);

// Course file uploads
router.post(
  "/course-files",
  uploadCourseFile.single("file"),
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        message: "Please select a file to upload.",
      });
    }

    const isVideo = req.file.mimetype.startsWith("video/");

    res.status(201).json({
      message: "File uploaded successfully.",
      file: {
        name: req.file.originalname,
        url: `/uploads/courses/${req.file.filename}`,
        type: isVideo ? "VIDEO" : "DOCUMENT",
        mimeType: req.file.mimetype,
        size: req.file.size,
      },
    });
  }
);

// Teacher course management (academic TeacherCourse / TeacherCourseLesson / TeacherCourseMaterial)
router.get("/courses", courses.listCourses);
router.post("/courses", courses.createCourse);
router.put("/courses/:id", courses.updateCourse);
router.delete("/courses/:id", courses.deleteCourse);
router.post("/courses/:id/chapters", courses.createChapter);
router.post("/chapters/:chapterId/lessons", courses.createCourseLesson);
router.post("/lessons/:lessonId/materials", courses.createLessonMaterial);
router.patch("/courses/:id/publish", courses.publishCourse);

// Live classes
router.get("/live-classes", liveClasses.teacherListLiveClasses);
router.post("/live-classes", liveClasses.teacherCreateLiveClass);
router.patch("/live-classes/:id/start", liveClasses.teacherStartLiveClass);
router.patch("/live-classes/:id/end", liveClasses.teacherEndLiveClass);
router.get("/live-classes/:id/room", liveClasses.teacherGetLiveRoom);
router.get(
  "/live-classes/:id/participants",
  liveClasses.teacherGetParticipants
);

// Analytics
router.get("/analytics", analyticsController);

// Settings
router.get("/settings", getSettingsController);
router.put("/settings/preferences", updatePreferencesController);
router.put("/settings/password", changePasswordController);

// Sponsored courses
router.use("/sponsored-courses", sponsoredCoursesRoutes);

export default router;
