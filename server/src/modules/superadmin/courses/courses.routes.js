import express, { Router } from "express";
import {
  approveCourseController,
  createCategoryController,
  createCourseController,
  deleteCategoryController,
  deleteCourseController,
  getCourseController,
  listCategoriesController,
  listCoursesController,
  listEligibleInstructorsController,
  listPendingCoursesController,
  rejectCourseController,
  requestCourseChangesController,
  updateCategoryController,
  updateCourseController,
  updateCourseStatusController,
  uploadCourseFileController,
} from "./courses.controller.js";

const router = Router();

// Course categories
router.get("/categories", listCategoriesController);
router.post("/categories", createCategoryController);
router.put("/categories/:categoryId", updateCategoryController);
router.delete("/categories/:categoryId", deleteCategoryController);

// Course asset uploads (image, video, pdf/docs)
router.post(
  "/upload",
  express.raw({
    type: ["application/octet-stream", "image/*", "video/*", "application/pdf", "application/*"],
    limit: "150mb",
  }),
  uploadCourseFileController
);

// Courses & review workflow
router.get("/pending", listPendingCoursesController);
router.get("/eligible-instructors", listEligibleInstructorsController);
router.get("/", listCoursesController);
router.get("/:id", getCourseController);
router.post("/", createCourseController);
router.put("/:id", updateCourseController);
router.patch("/:id/approve", approveCourseController);
router.patch("/:id/reject", rejectCourseController);
router.patch("/:id/request-changes", requestCourseChangesController);
router.patch("/:id/status", updateCourseStatusController);
router.delete("/:id", deleteCourseController);

export default router;
