import { Router } from "express";
import * as controller from "./public-learning.controller.js";

import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";

import {
  getCertificates,
  getCertificateDetails,
} from "./certificates.controller.js";

const router = Router();

// Both Teachers and Students can use Public Learning.
router.use(
  authenticate,
  authorize("TEACHER", "STUDENT")
);

router.get("/catalog", controller.getCatalog);
router.get("/my-learning", controller.getMyLearning);
router.get("/wishlist", controller.getWishlist);

router.post("/enroll/:courseId", controller.enrollCourse);
router.post("/wishlist/:courseId", controller.toggleWishlist);

// Support both POST and DELETE for wishlist actions.
router.delete("/wishlist/:courseId", controller.toggleWishlist);

router.patch(
  "/lessons/:lessonId/progress",
  controller.updateLessonProgress
);

router.get("/certificates", getCertificates);
router.get("/certificates/:id", getCertificateDetails);

export default router;