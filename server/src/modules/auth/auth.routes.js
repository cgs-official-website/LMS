import { Router } from "express";

import {
  activateInstructorController,
  instructorCheckoutController,
  instructorVerifyPaymentController,
  loginController,
  registerController,
  meController,
  resendInstructorActivationController,
  subscriptionSummaryController,
  verifyInstructorActivationController,
} from "./auth.controller.js";

import { authenticate } from "../../middleware/authMiddleware.js";

const router = Router();

// User registration
router.post("/register", registerController);

// User login
router.post("/login", loginController);
router.get("/activate-instructor/verify", verifyInstructorActivationController);
router.post("/activate-instructor/checkout", instructorCheckoutController);
router.post("/activate-instructor/verify-payment", instructorVerifyPaymentController);
router.post("/activate-instructor", activateInstructorController);
router.post("/activate-instructor/resend", resendInstructorActivationController);

// Get logged-in user
router.get("/me", authenticate, meController);
router.get("/subscription", authenticate, subscriptionSummaryController);

export default router;