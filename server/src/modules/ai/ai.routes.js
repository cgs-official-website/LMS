import { Router } from "express";
import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";
import * as controller from "./ai.controller.js";

const router = Router();
router.use(authenticate, authorize("TEACHER"));
router.get("/resources", controller.listResources);
router.post("/resources", controller.addResource);
router.post("/chat", controller.chat);
router.post("/generate", controller.generateContent);
export default router;
