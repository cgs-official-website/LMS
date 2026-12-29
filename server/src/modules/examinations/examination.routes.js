import { Router } from "express";

import * as controller from "./examination.controller.js";

import { authenticate } from "../../middleware/authMiddleware.js";
import { authorize } from "../../middleware/roleMiddleware.js";

const router = Router();

router.use(authenticate, authorize("TEACHER"));

router.post("/", controller.create);

router.get("/", controller.list);

router.get("/:id", controller.getOne);

router.put("/:id", controller.update);

router.delete("/:id", controller.remove);

router.patch("/:id/publish", controller.publish);

export default router;