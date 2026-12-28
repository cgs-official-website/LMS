import * as instructorsService from "./instructors.service.js";
import { sendSuccess } from "../superadmin.utils.js";

export async function listInstructorsController(req, res, next) {
  try {
    const result = await instructorsService.listInstructors(req.query);
    return sendSuccess(res, { success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

export async function getInstructorController(req, res, next) {
  try {
    const data = await instructorsService.getInstructorById(req.params.id);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function getInstructorCoursesController(req, res, next) {
  try {
    const data = await instructorsService.getInstructorCourses(req.params.id);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function createInstructorController(req, res, next) {
  try {
    const data = await instructorsService.createInstructor(req.body || {});
    return sendSuccess(res, { success: true, message: "Instructor created.", data }, 201);
  } catch (error) {
    return next(error);
  }
}

export async function updateInstructorController(req, res, next) {
  try {
    const data = await instructorsService.updateInstructor(req.params.id, req.body || {});
    return sendSuccess(res, { success: true, message: "Instructor updated.", data });
  } catch (error) {
    return next(error);
  }
}

export async function reviewInstructorApplicationController(req, res, next) {
  try {
    const data = await instructorsService.reviewInstructorApplication(req.params.id, req.body || {});
    const statusText = data.teacherProfile?.applicationStatus?.toLowerCase() || "updated";
    const toEmail = data.recipientEmail || data.email;
    return sendSuccess(res, {
      success: true,
      message:
        data.emailSent === false
          ? `Instructor application ${statusText} (email delivery to ${toEmail} logged as failed).`
          : `Instructor application ${statusText} and notification email sent to ${toEmail}.`,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateInstructorStatusController(req, res, next) {
  try {
    const data = await instructorsService.updateInstructorStatus(req.params.id, req.body?.status);
    return sendSuccess(res, {
      success: true,
      message: `Instructor status updated to ${data.status}.`,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteInstructorController(req, res, next) {
  try {
    const data = await instructorsService.deleteInstructor(req.params.id);
    return sendSuccess(res, { success: true, message: "Instructor deleted.", data });
  } catch (error) {
    return next(error);
  }
}

export async function listInstructorRequestsController(req, res, next) {
  try {
    const result = await instructorsService.listInstructorRequests(req.query);
    return sendSuccess(res, { success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

export async function getInstructorRequestController(req, res, next) {
  try {
    const data = await instructorsService.getInstructorRequestById(req.params.id);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function downloadInstructorRequestDocumentController(req, res, next) {
  try {
    const { filePath, fileName, mimeType } = await instructorsService.getInstructorRequestDocument(req.params.id);
    res.setHeader("Content-Type", mimeType);
    res.setHeader("Content-Disposition", `inline; filename="${fileName.replaceAll('"', "")}"`);
    return res.sendFile(filePath);
  } catch (error) {
    return next(error);
  }
}

export async function approveInstructorRequestController(req, res, next) {
  try {
    const result = await instructorsService.approveInstructorRequest(req.params.id, req.user.id);
    const toEmail = result.recipientEmail || result.instructor?.email || result.request?.email;
    return sendSuccess(res, {
      success: true,
      message: result.emailSent
        ? `Instructor request approved, account created, and activation link emailed to ${toEmail}.`
        : `Instructor request approved and account created (email delivery to ${toEmail} logged as failed).`,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function rejectInstructorRequestController(req, res, next) {
  try {
    const result = await instructorsService.rejectInstructorRequest(
      req.params.id,
      req.user.id,
      req.body?.reason ?? req.body?.reviewNote
    );
    const toEmail = result.recipientEmail || result.request?.email;
    return sendSuccess(res, {
      success: true,
      message: result.emailSent
        ? `Instructor request rejected and notification email sent to ${toEmail}.`
        : `Instructor request rejected (email delivery to ${toEmail} logged as failed).`,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteInstructorRequestController(req, res, next) {
  try {
    const data = await instructorsService.deleteInstructorRequest(req.params.id);
    return sendSuccess(res, { success: true, message: "Instructor request removed.", data });
  } catch (error) {
    return next(error);
  }
}

export async function resendInstructorActivationController(req, res, next) {
  try {
    const result = await instructorsService.resendInstructorActivation(req.params.id);
    return sendSuccess(res, {
      success: true,
      message: result.emailSent
        ? `New 48-hour activation link sent to ${result.recipientEmail}.`
        : `Generated new activation link, but email delivery to ${result.recipientEmail} failed.`,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}
