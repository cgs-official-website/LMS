import * as coursesService from "./courses.service.js";
import { sendSuccess } from "../superadmin.utils.js";

export async function listCategoriesController(req, res, next) {
  try {
    const data = await coursesService.listCategories();
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function createCategoryController(req, res, next) {
  try {
    const data = await coursesService.createCategory(req.body || {});
    return sendSuccess(res, { success: true, message: "Category created.", data }, 201);
  } catch (error) {
    return next(error);
  }
}

export async function updateCategoryController(req, res, next) {
  try {
    const data = await coursesService.updateCategory(req.params.categoryId, req.body || {});
    return sendSuccess(res, { success: true, message: "Category updated.", data });
  } catch (error) {
    return next(error);
  }
}

export async function deleteCategoryController(req, res, next) {
  try {
    const data = await coursesService.deleteCategory(req.params.categoryId);
    return sendSuccess(res, { success: true, message: "Category deleted.", data });
  } catch (error) {
    return next(error);
  }
}

export async function listCoursesController(req, res, next) {
  try {
    const result = await coursesService.listCourses(req.query);
    return sendSuccess(res, { success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

export async function listPendingCoursesController(req, res, next) {
  try {
    const result = await coursesService.listPendingCourses(req.query);
    return sendSuccess(res, { success: true, ...result });
  } catch (error) {
    return next(error);
  }
}

export async function listEligibleInstructorsController(req, res, next) {
  try {
    const data = await coursesService.listEligibleInstructors(req.query?.institutionId || null);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function getCourseController(req, res, next) {
  try {
    const data = await coursesService.getCourseById(req.params.id);
    return sendSuccess(res, { success: true, data });
  } catch (error) {
    return next(error);
  }
}

export async function uploadCourseFileController(req, res, next) {
  try {
    const fileName = req.headers["x-file-name"]
      ? decodeURIComponent(String(req.headers["x-file-name"]))
      : req.query.fileName || req.body?.fileName;
    const mimeType = req.headers["x-file-type"] || req.query.mimeType || req.body?.mimeType || req.headers["content-type"];
    const kind = req.headers["x-upload-kind"] || req.query.kind || req.body?.kind || "document";

    let buffer;
    if (Buffer.isBuffer(req.body)) {
      buffer = req.body;
    } else if (req.body?.fileData) {
      const rawData = String(req.body.fileData);
      const base64Part = rawData.includes(",") ? rawData.split(",").pop() : rawData;
      buffer = Buffer.from(base64Part, "base64");
    }

    const data = await coursesService.saveCourseUpload({ fileName, mimeType, kind, buffer });
    return sendSuccess(res, { success: true, message: "Course file uploaded.", data }, 201);
  } catch (error) {
    return next(error);
  }
}

export async function createCourseController(req, res, next) {
  try {
    const data = await coursesService.createCourse(req.body || {}, req.user.id);
    return sendSuccess(res, { success: true, message: "Course created and assigned to instructor.", data }, 201);
  } catch (error) {
    return next(error);
  }
}

export async function updateCourseController(req, res, next) {
  try {
    const data = await coursesService.updateCourse(req.params.id, req.body || {});
    return sendSuccess(res, { success: true, message: "Course updated.", data });
  } catch (error) {
    return next(error);
  }
}

export async function approveCourseController(req, res, next) {
  try {
    const data = await coursesService.approveCourse(req.params.id);
    return sendSuccess(res, { success: true, message: "Course approved and published.", data });
  } catch (error) {
    return next(error);
  }
}

export async function rejectCourseController(req, res, next) {
  try {
    const data = await coursesService.rejectOrRequestChanges(
      req.params.id,
      "REJECTED",
      req.body?.reason ?? req.body?.reviewNote
    );
    return sendSuccess(res, { success: true, message: "Course rejected with feedback.", data });
  } catch (error) {
    return next(error);
  }
}

export async function requestCourseChangesController(req, res, next) {
  try {
    const data = await coursesService.rejectOrRequestChanges(
      req.params.id,
      "CHANGES_REQUESTED",
      req.body?.reviewNote ?? req.body?.reason
    );
    return sendSuccess(res, { success: true, message: "Modifications requested from instructor.", data });
  } catch (error) {
    return next(error);
  }
}

export async function updateCourseStatusController(req, res, next) {
  try {
    const data = await coursesService.updateCourseStatus(req.params.id, req.body?.status);
    return sendSuccess(res, { success: true, message: `Course status updated to ${data.status}.`, data });
  } catch (error) {
    return next(error);
  }
}

export async function deleteCourseController(req, res, next) {
  try {
    const data = await coursesService.deleteCourse(req.params.id);
    return sendSuccess(res, { success: true, message: "Course deleted.", data });
  } catch (error) {
    return next(error);
  }
}
