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
import setupRoutes from "./setup.routes.js";
import permissionRoutes from "./permissions.routes.js";
import sponsorshipRoutes from "./sponsorship.routes.js";
import reportRoutes from "./reports.routes.js";
import overviewRoutes from "./overview.routes.js";
import settingsRoutes from "./settings.routes.js";
import peopleRoutes from "./people.routes.js";
import billingRoutes from "./billing.routes.js";
import institutionSupportRoutes from "./institution-support.routes.js";
import teacherModuleAccessRoutes from "./teacher-module-access.routes.js";

const router = Router();

router.use(authenticate, authorize("INSTITUTION_ADMIN"));

router.get("/dashboard", dashboardController);
router.get("/teachers", listTeachersController);
router.post("/teachers", createTeacherController);
router.get("/students", listStudentsController);
router.post("/students", createStudentController);

router.use(setupRoutes);
router.use(permissionRoutes);
router.use(sponsorshipRoutes);
router.use(reportRoutes);
router.use(overviewRoutes);
router.use(settingsRoutes);
router.use(peopleRoutes);
router.use(setupRoutes);
router.use(permissionRoutes);
router.use(sponsorshipRoutes);
router.use(reportRoutes);
router.use(overviewRoutes);
router.use(settingsRoutes);
router.use(billingRoutes);
router.use(institutionSupportRoutes);
router.use(teacherModuleAccessRoutes);
export default router;