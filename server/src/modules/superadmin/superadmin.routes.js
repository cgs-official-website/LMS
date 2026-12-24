import { Router } from "express";

import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";

import dashboardRoutes from "./dashboard/dashboard.routes.js";
import organizationsRoutes from "./organizations/organizations.routes.js";
import usersRoutes from "./users/users.routes.js";
import instructorsRoutes from "./instructors/instructors.routes.js";
import coursesRoutes from "./courses/courses.routes.js";
import paymentsRoutes from "./payments/payments.routes.js";
import plansRoutes from "./plans/plans.routes.js";
import supportRoutes from "./support/support.routes.js";
import reportsRoutes from "./reports/reports.routes.js";
import settingsRoutes from "./settings/settings.routes.js";
import emailTemplatesRoutes from "./email-templates/email-templates.routes.js";
import notificationsRoutes from "./notifications/notifications.routes.js";

const router = Router();

// Enforce JWT authentication and SUPER_ADMIN role across all Super Admin APIs
router.use(authenticate, authorize("SUPER_ADMIN"));

router.use("/dashboard", dashboardRoutes);
router.use("/organizations", organizationsRoutes);
router.use("/users", usersRoutes);
router.use("/instructors", instructorsRoutes);
router.use("/courses", coursesRoutes);
router.use("/payments", paymentsRoutes);
router.use("/plans", plansRoutes);
router.use("/support", supportRoutes);
router.use("/reports", reportsRoutes);
router.use("/settings", settingsRoutes);
router.use("/email-templates", emailTemplatesRoutes);
router.use("/notifications", notificationsRoutes);

export default router;
