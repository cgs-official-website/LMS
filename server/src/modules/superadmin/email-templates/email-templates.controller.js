import * as emailTemplatesService from "./email-templates.service.js";
import { sendSuccess } from "../superadmin.utils.js";

export async function verifySmtpController(req, res, next) {
  try {
    const data = await emailTemplatesService.verifySmtpConnection();
    return sendSuccess(res, { success: true, message: "SMTP connection verified.", data });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || "SMTP connection failed." });
  }
}

export async function listEmailTemplatesController(req, res, next) {
  try {
    const result = await emailTemplatesService.listEmailTemplates(req.query);
    return sendSuccess(res, { success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

export async function listEmailLogsController(req, res, next) {
  try {
    const result = await emailTemplatesService.listEmailLogs(req.query);
    return sendSuccess(res, { success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

export async function getEmailTemplateController(req, res, next) {
  try {
    const data = await emailTemplatesService.getEmailTemplateById(req.params.id);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function createEmailTemplateController(req, res, next) {
  try {
    const data = await emailTemplatesService.createEmailTemplate(req.body || {});
    return sendSuccess(
      res,
      { success: true, message: "Email template created successfully.", data },
      201
    );
  } catch (error) {
    return next(error);
  }
}

export async function updateEmailTemplateController(req, res, next) {
  try {
    const data = await emailTemplatesService.updateEmailTemplate(req.params.id, req.body || {});
    return sendSuccess(res, {
      success: true,
      message: "Email template updated successfully.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteEmailTemplateController(req, res, next) {
  try {
    const data = await emailTemplatesService.deleteEmailTemplate(req.params.id);
    return sendSuccess(res, {
      success: true,
      message: "Email template deleted successfully.",
      data,
    });
  } catch (error) {
    return next(error);
  }
}
