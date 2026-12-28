import { Router } from "express";
import {
  getSettingsController,
  updateBulkSettingsController,
  updateSettingsCategoryController,
} from "./settings.controller.js";

const router = Router();

router.get("/", getSettingsController);
router.put("/", updateBulkSettingsController);
router.put("/:category", updateSettingsCategoryController);

export default router;
