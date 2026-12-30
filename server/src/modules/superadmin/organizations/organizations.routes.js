import { Router } from "express";
import {
  approveOrganizationController,
  confirmOrganizationPaymentController,
  createOrganizationController,
  deleteOrganizationController,
  getOrganizationController,
  initiateOrganizationPaymentController,
  listOrganizationsController,
  updateOrganizationController,
  updateOrganizationStatusController,
} from "./organizations.controller.js";

const router = Router();

router.get("/", listOrganizationsController);
router.get("/:id", getOrganizationController);
router.post("/", createOrganizationController);
router.put("/:id", updateOrganizationController);
router.post("/:id/payment/initiate", initiateOrganizationPaymentController);
router.post("/:id/payment/confirm", confirmOrganizationPaymentController);
router.patch("/:id/approve", approveOrganizationController);
router.patch("/:id/status", updateOrganizationStatusController);
router.delete("/:id", deleteOrganizationController);

export default router;
