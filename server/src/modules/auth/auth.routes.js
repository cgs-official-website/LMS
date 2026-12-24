import { Router } from "express";

import {
  loginController,
  registerController,
  meController,
} from "./auth.controller.js";

import { authenticate } from "../../middleware/authMiddleware.js";

const router = Router();

// User registration
router.post("/register", registerController);

// User login
router.post("/login", loginController);

// Get logged-in user
router.get("/me", authenticate, meController);

export default router;