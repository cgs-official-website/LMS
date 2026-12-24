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



const router = Router();

router.use(authenticate, authorize("TEACHER"));

router.get("/dashboard", dashboardController);
router.get("/schedule/today", todayScheduleController);
router.get("/classes", classesController);
router.get("/students", studentsController);
router.get("/profile", getProfileController);
router.put("/profile", updateProfileController);

router.get("/lessons", content.teacherListLessons);
router.post("/lessons", content.teacherCreateLesson);
router.delete("/lessons/:id", content.teacherDeleteLesson);

router.get("/assignments", content.teacherListAssignments);
router.post("/assignments", content.teacherCreateAssignment);
router.get("/assignments/:id/submissions", content.teacherListSubmissions);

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



export default router;