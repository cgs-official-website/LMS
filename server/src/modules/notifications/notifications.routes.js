import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";

import {
  getNotificationsController,
  getUnreadCountController,
  markAsReadController,
  markAllAsReadController,
} from "./notifications.controller.js";

const router = Router();

router.use(authenticate);

// Get all notifications
router.get("/", getNotificationsController);

// Get unread notification count
router.get("/unread-count", getUnreadCountController);

// Mark all notifications as read
router.patch("/mark-all-read", markAllAsReadController);

// Mark one notification as read
router.patch("/:id/read", markAsReadController);

export default router;