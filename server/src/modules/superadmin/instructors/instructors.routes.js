import { Router } from "express";
import {
  approveInstructorRequestController,
  createInstructorController,
  deleteInstructorController,
  deleteInstructorRequestController,
  downloadInstructorRequestDocumentController,
  getInstructorController,
  getInstructorCoursesController,
  getInstructorRequestController,
  listInstructorRequestsController,
  listInstructorsController,
  rejectInstructorRequestController,
  resendInstructorActivationController,
  reviewInstructorApplicationController,
  updateInstructorController,
  updateInstructorStatusController,
} from "./instructors.controller.js";

const router = Router();

// Public instructor registration requests (Super Admin review)
router.get("/requests", listInstructorRequestsController);
router.get("/requests/:id", getInstructorRequestController);
router.get("/requests/:id/document", downloadInstructorRequestDocumentController);
router.patch("/requests/:id/approve", approveInstructorRequestController);
router.patch("/requests/:id/reject", rejectInstructorRequestController);
router.delete("/requests/:id", deleteInstructorRequestController);

router.get("/", listInstructorsController);
router.get("/:id", getInstructorController);
router.get("/:id/courses", getInstructorCoursesController);
router.post("/", createInstructorController);
router.put("/:id", updateInstructorController);
router.patch("/:id/application", reviewInstructorApplicationController);
router.patch("/:id/status", updateInstructorStatusController);
router.post("/:id/resend-activation", resendInstructorActivationController);
router.delete("/:id", deleteInstructorController);

export default router;
