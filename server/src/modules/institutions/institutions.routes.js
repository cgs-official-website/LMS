import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";
import {
  dashboardController,
  listTeachersController,
  createTeacherController,
  listStudentsController,
  createStudentController,
} from "./institutions.controller.js";

const router = Router();

router.use(authenticate, authorize("INSTITUTION_ADMIN"));

router.get("/dashboard", dashboardController);
router.get("/teachers", listTeachersController);
router.post("/teachers", createTeacherController);
router.get("/students", listStudentsController);
router.post("/students", createStudentController);

export default router;