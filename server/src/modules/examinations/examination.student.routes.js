import { Router } from "express";
import * as controller from "./examination.student.controller.js";
import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";

const router = Router();

router.use(authenticate, authorize("STUDENT"));

router.get("/", controller.list);
router.get("/results", controller.results);
router.post("/:id/start", controller.start);
router.post("/attempts/:attemptId/submit", controller.submit);

export default router;