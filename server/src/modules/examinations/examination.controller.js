import * as service from "./examination.service.js";
import { validateAssessment } from "./examination.validation.js";

function getUserId(req) {
  return req.user?.userId ?? req.user?.id;
}

function sendError(res, error) {
  console.error("Assessment error:", error);

  return res.status(error.status || 500).json({
    message: error.message || "Internal server error.",
  });
}

export async function create(req, res) {
  try {
    const errors = validateAssessment(req.body);

    if (errors.length) {
      return res.status(400).json({ errors });
    }

    const result = await service.createAssessment(
      getUserId(req),
      req.body
    );

    return res.status(201).json({
      message: "Assessment created successfully.",
      assessment: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function list(req, res) {
  try {
    const result = await service.listAssessments(getUserId(req));

    return res.json({ assessments: result });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function getOne(req, res) {
  try {
    const result = await service.getAssessment(
      getUserId(req),
      req.params.id
    );

    return res.json({ assessment: result });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function update(req, res) {
  try {
    const errors = validateAssessment(req.body, true);

    if (errors.length) {
      return res.status(400).json({ errors });
    }

    const result = await service.updateAssessment(
      getUserId(req),
      req.params.id,
      req.body
    );

    return res.json({
      message: "Assessment updated successfully.",
      assessment: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function remove(req, res) {
  try {
    const result = await service.deleteAssessment(
      getUserId(req),
      req.params.id
    );

    return res.json(result);
  } catch (error) {
    return sendError(res, error);
  }
}

export async function publish(req, res) {
  try {
    const result = await service.publishAssessment(
      getUserId(req),
      req.params.id
    );

    return res.json({
      message: "Assessment published successfully.",
      assessment: result,
    });
  } catch (error) {
    return sendError(res, error);
  }
}