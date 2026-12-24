import { Router } from "express";
import {
  approveOrganizationController,
  createOrganizationController,
  deleteOrganizationController,
  getOrganizationController,
  listOrganizationsController,
  updateOrganizationController,
  updateOrganizationStatusController,
} from "./organizations.controller.js";

const router = Router();

router.get("/", listOrganizationsController);
router.get("/:id", getOrganizationController);
router.post("/", createOrganizationController);
router.put("/:id", updateOrganizationController);
router.patch("/:id/approve", approveOrganizationController);
router.patch("/:id/status", updateOrganizationStatusController);
router.delete("/:id", deleteOrganizationController);

export default router;
