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

const router = Router();

router.use(authenticate, authorize("STUDENT"));

router.get("/dashboard", dashboardController);
router.get("/courses", coursesController);
router.get("/profile", getProfileController);
router.put("/profile", updateProfileController);

router.get("/lessons", content.studentListLessons);
router.get("/assignments", content.studentListAssignments);
router.post("/assignments/:id/submit", content.studentSubmitAssignment);

export default router;