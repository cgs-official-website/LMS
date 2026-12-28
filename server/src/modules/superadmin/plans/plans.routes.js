import { Router } from "express";
import {
  assignSubscriptionController,
  createPlanController,
  deletePlanController,
  getPlanController,
  listPlansController,
  listSubscriptionsController,
  setPlanStatusController,
  updatePlanController,
  updateSubscriptionController,
} from "./plans.controller.js";

const router = Router();

router.get("/subscriptions", listSubscriptionsController);
router.patch("/subscriptions/:subscriptionId", updateSubscriptionController);

router.get("/", listPlansController);
router.get("/:id", getPlanController);
router.post("/", createPlanController);
router.put("/:id", updatePlanController);
router.patch("/:id/status", setPlanStatusController);
router.delete("/:id", deletePlanController);
router.post("/:id/subscriptions", assignSubscriptionController);

export default router;
