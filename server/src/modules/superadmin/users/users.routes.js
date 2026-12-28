import { Router } from "express";
import {
  createUserController,
  deleteUserController,
  exportUsersController,
  getUserController,
  getUserMetaController,
  getUserSummaryController,
  listUsersController,
  updateUserController,
  updateUserStatusController,
} from "./users.controller.js";

const router = Router();

router.get("/summary", getUserSummaryController);
router.get("/meta", getUserMetaController);
router.get("/export", exportUsersController);
router.get("/", listUsersController);
router.get("/:id", getUserController);
router.post("/", createUserController);
router.put("/:id", updateUserController);
router.patch("/:id/status", updateUserStatusController);
router.delete("/:id", deleteUserController);

export default router;
