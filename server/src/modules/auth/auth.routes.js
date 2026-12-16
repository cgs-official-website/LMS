import { Router } from "express";

import {
  loginController,
  registerController,
  meController,
} from "./auth.controller.js";

import { authenticate } from "../../middleware/authMiddleware.js";

const router = Router();

router.post("/register", registerController);
router.post("/login", loginController);
router.get("/me", authenticate, meController);

export default router;