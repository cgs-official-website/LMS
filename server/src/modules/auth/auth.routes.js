import { Router } from "express";

import {
  loginController,
  registerController,
  meController,
  changePasswordController,
} from "./auth.controller.js";

import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";

const router = Router();

router.post("/register", registerController);
router.post("/login", loginController);

router.get("/me", authenticate, meController);

// Change password – authenticated students only
router.put(
  "/change-password",
  authenticate,
  authorize("STUDENT"),
  changePasswordController
);

export default router;