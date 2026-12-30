import { Router } from "express";

import {
  activateInstructorController,
  instructorCheckoutController,
  instructorVerifyPaymentController,
  loginController,
  registerController,
  meController,
  changePasswordController,
  resendInstructorActivationController,
  subscriptionSummaryController,
  verifyInstructorActivationController,
} from "./auth.controller.js";

import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";

const router = Router();

router.post("/register", registerController);
router.post("/login", loginController);
router.get("/activate-instructor/verify", verifyInstructorActivationController);
router.post("/activate-instructor/checkout", instructorCheckoutController);
router.post("/activate-instructor/verify-payment", instructorVerifyPaymentController);
router.post("/activate-instructor", activateInstructorController);
router.post("/activate-instructor/resend", resendInstructorActivationController);

// Get logged-in user
router.get("/me", authenticate, meController);
router.get("/subscription", authenticate, subscriptionSummaryController);

// Change password – authenticated students only
router.put(
  "/change-password",
  authenticate,
  authorize("STUDENT"),
  changePasswordController
);

export default router;