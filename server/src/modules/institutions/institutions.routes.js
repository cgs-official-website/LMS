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
import reportRoutes from "./reports.routes.js";
import overviewRoutes from "./overview.routes.js";
import settingsRoutes from "./settings.routes.js";
import peopleRoutes from "./people.routes.js";
import billingRoutes from "./billing.routes.js";
import institutionSupportRoutes from "./institution-support.routes.js";
import teacherModuleAccessRoutes from "./teacher-module-access.routes.js";
import institutionSponsoredRoutes from "./institution-sponsored.routes.js";
import { requireInstitutionModule } from "../superadmin/plans/subscriptionAccess.service.js";

const router = Router();

router.use(authenticate, authorize("INSTITUTION_ADMIN"));

// Path-scoped dynamic subscription plan module gating (9 Institution Admin modules)
router.use(["/dashboard", "/overview"], requireInstitutionModule("Dashboard"));
router.use(
  ["/teachers", "/students", "/email-config", "/import-history", "/people"],
  requireInstitutionModule("People")
);
router.use(
  ["/setup", "/classes", "/sections", "/subjects", "/assignments"],
  requireInstitutionModule("Academic Setup")
);
router.use(
  ["/permissions", "/teacher-module-access"],
  requireInstitutionModule("Roles & Permissions")
);
router.use("/sponsored", requireInstitutionModule("Sponsored Courses"));
router.use("/billing", requireInstitutionModule("Billing"));
router.use("/reports", requireInstitutionModule("Reports"));
router.use("/support", requireInstitutionModule("Support"));
router.use("/settings", requireInstitutionModule("Settings"));

router.use(billingRoutes);

router.get("/dashboard", dashboardController);
router.get("/teachers", listTeachersController);
router.post("/teachers", createTeacherController);
router.get("/students", listStudentsController);
router.post("/students", createStudentController);

router.use(setupRoutes);
router.use(permissionRoutes);
router.use(reportRoutes);
router.use(overviewRoutes);
router.use(settingsRoutes);
router.use(peopleRoutes);
router.use(institutionSupportRoutes);
router.use(teacherModuleAccessRoutes);
router.use("/sponsored", institutionSponsoredRoutes);

export default router;
