import { Router } from "express";

import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";

import * as controller from "./ai.controller.js";

import * as resourceController from "../resources/resources.controller.js";

import {
  uploadResourceFile,
} from "../resources/resourceUpload.middleware.js";

const router = Router();

router.use(authenticate, authorize("TEACHER"));

// FILE RESOURCES

router.get(
  "/resources",
  resourceController.listTeacherResources
);

router.post(
  "/resources/upload",
  uploadResourceFile,
  resourceController.uploadResource
);

router.get(
  "/resources/:id/download",
  resourceController.downloadTeacherResource
);

router.delete(
  "/resources/:id",
  resourceController.deleteTeacherResource
);

// EXISTING TEXT RESOURCE FUNCTIONALITY

router.post("/resources", controller.addResource);

// EXISTING AI FUNCTIONALITY

router.post("/chat", controller.chat);

router.post("/generate", controller.generateContent);

export default router;