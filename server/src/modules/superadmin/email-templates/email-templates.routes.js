import { Router } from "express";
import {
  createEmailTemplateController,
  deleteEmailTemplateController,
  getEmailTemplateController,
  listEmailLogsController,
  listEmailTemplatesController,
  updateEmailTemplateController,
  verifySmtpController,
} from "./email-templates.controller.js";

const router = Router();

router.get("/smtp-status", verifySmtpController);
router.get("/logs", listEmailLogsController);
router.get("/", listEmailTemplatesController);
router.get("/:id", getEmailTemplateController);
router.post("/", createEmailTemplateController);
router.put("/:id", updateEmailTemplateController);
router.delete("/:id", deleteEmailTemplateController);

export default router;
