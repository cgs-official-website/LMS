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
import * as content from "../content/content.controller.js";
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
import {
  getTeacherModuleAccess,
} from "./teacher-module-access.js";
import { requireTeacherModule } from "../../middleware/requireTeacherModule.js";


const router = Router();

router.use(authenticate, authorize("TEACHER"));

router.get("/dashboard", dashboardController);
router.get("/schedule/today", todayScheduleController);
router.get("/classes", classesController);
router.get("/students", studentsController);
router.get("/profile", getProfileController);
router.put("/profile", updateProfileController);

router.get("/lessons", lessons.teacherListLessons);

router.post("/lessons", lessons.teacherCreateLesson);

router.put("/lessons/:id", lessons.teacherUpdateLesson);

router.delete("/lessons/:id", lessons.teacherDeleteLesson);

// ASSIGNMENT MANAGEMENT

router.get(
  "/assignments",
  assignments.teacherListAssignments
);

router.post(
  "/assignments",
  assignments.teacherCreateAssignment
);

router.put(
  "/assignments/:id",
  assignments.teacherUpdateAssignment
);

router.delete(
  "/assignments/:id",
  assignments.teacherDeleteAssignment
);

router.get(
  "/assignments/:id/submissions",
  assignments.teacherListSubmissions
);

router.patch(
  "/submissions/:submissionId/grade",
  assignments.teacherGradeSubmission
);


router.put(
  "/assignments/:id",
  content.teacherUpdateAssignment
);

router.delete(
  "/assignments/:id",
  content.teacherDeleteAssignment
);

router.patch(
  "/submissions/:submissionId/grade",
  content.teacherGradeSubmission
);
router.get("/gradebook/:teachingId", gradebookController);
router.get("/attendance/:teachingId", getAttendance);
router.put("/attendance/:teachingId", saveAttendance);
router.get("/remedial/:teachingId", getRemedial);
router.post("/remedial/:teachingId", addRemedial);
router.patch("/remedial-tasks/:id", completeRemedial);
router.get("/timetable", listTimetable);
router.post("/timetable", addPeriod);
router.delete("/timetable/:id", deletePeriod);
router.get("/catch-up/:teachingId", getCatchUp);
router.post("/catch-up/:teachingId", sendCatchUp);
router.get("/performance/:teachingId", performanceController);
router.post("/performance/:teachingId/notify", notifyController);
router.get("/announcements/:teachingId", listAnnouncements);
router.post("/announcements/:teachingId", createAnnouncement);
router.delete("/announcements/:id", deleteAnnouncement);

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


// =============================================
// TEACHER COURSE MANAGEMENT
// =============================================

router.get("/courses", courses.listCourses);

router.post("/courses", courses.createCourse);

router.put("/courses/:id", courses.updateCourse);

router.delete("/courses/:id", courses.deleteCourse);

router.post("/courses/:id/chapters", courses.createChapter);

router.post(
  "/chapters/:chapterId/lessons",
  courses.createCourseLesson
);

router.post(
  "/lessons/:lessonId/materials",
  courses.createLessonMaterial
);

router.patch(
  "/courses/:id/publish",
  courses.publishCourse
);
// LIVE CLASSES

router.get("/live-classes", liveClasses.teacherListLiveClasses);

router.post("/live-classes", liveClasses.teacherCreateLiveClass);

router.patch(
  "/live-classes/:id/start",
  liveClasses.teacherStartLiveClass
);

router.patch(
  "/live-classes/:id/end",
  liveClasses.teacherEndLiveClass
);

router.get(
  "/live-classes/:id/room",
  liveClasses.teacherGetLiveRoom
);

router.get(
  "/live-classes/:id/participants",
  liveClasses.teacherGetParticipants
);

router.get("/analytics", analyticsController);
// TEACHER SETTINGS

router.get("/settings", getSettingsController);

router.put(
  "/settings/preferences",
  updatePreferencesController
);

router.put(
  "/settings/password",
  changePasswordController
);
router.get("/gradebook/:teachingId", requireTeaching("marks", "view"), gradebookController);
router.get("/attendance/:teachingId", requireTeaching("attendance", "view"), getAttendance);
router.put("/attendance/:teachingId", requireTeaching("attendance", "edit"), saveAttendance);
router.get("/remedial/:teachingId", requireTeaching("marks", "view"), getRemedial);
router.post("/remedial/:teachingId", requireTeaching("marks", "add"), addRemedial);
router.get("/catch-up/:teachingId", requireTeaching("attendance", "view"), getCatchUp);
router.post("/catch-up/:teachingId", requireTeaching("announcements", "add"), sendCatchUp);
router.get("/performance/:teachingId", requireTeaching("marks", "view"), performanceController);
router.post("/performance/:teachingId/notify", requireTeaching("announcements", "add"), notifyController);
router.get("/announcements/:teachingId", requireTeaching("announcements", "view"), listAnnouncements);
router.post("/announcements/:teachingId", requireTeaching("announcements", "add"), createAnnouncement);

router.use(
  "/sponsored-courses",
  sponsoredCoursesRoutes
);
router.get("/module-access", getTeacherModuleAccess);
router.use("/courses", requireTeacherModule("createCourse"));
router.use("/live-classes", requireTeacherModule("liveClasses"));
router.use("/analytics", requireTeacherModule("analytics"));

router.use("/assignments", requireTeacherModule("assignments"));
router.use("/lessons", requireTeacherModule("lessons"));
router.use("/gradebook", requireTeacherModule("gradebook"));
router.use("/attendance", requireTeacherModule("attendance"));
router.use("/performance", requireTeacherModule("performance"));

export default router;