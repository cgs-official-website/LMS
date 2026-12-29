import { Router } from "express";
import * as controller from "./examination.grading.controller.js";
import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";

const router = Router();

router.use(authenticate, authorize("TEACHER"));

router.get("/:id/attempts", controller.listAttempts);
router.patch("/answers/:answerId/grade", controller.gradeAnswer);

export default router;