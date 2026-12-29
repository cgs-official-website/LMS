import { Router } from "express";
import {
  deleteNotificationController,
  listNotificationsController,
  markAllReadController,
  markReadController,
  streamNotificationsController,
} from "./notifications.controller.js";

const router = Router();

router.get("/stream", streamNotificationsController);
router.get("/", listNotificationsController);
router.patch("/read-all", markAllReadController);
router.patch("/:id/read", markReadController);
router.delete("/:id", deleteNotificationController);

export default router;
