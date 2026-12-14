import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";
import {
  dashboardController,
  classesController,
  studentsController,
  getProfileController,
  updateProfileController,
} from "./teachers.controller.js";

const router = Router();

router.use(authenticate, authorize("TEACHER"));

router.get("/dashboard", dashboardController);
router.get("/classes", classesController);
router.get("/students", studentsController);
router.get("/profile", getProfileController);
router.put("/profile", updateProfileController);

export default router;