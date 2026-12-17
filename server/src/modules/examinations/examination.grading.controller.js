import * as service from "./examination.grading.service.js";

function handleError(res, error) {
  return res.status(error.status || 500).json({
    message: error.message || "Something went wrong.",
  });
}

function getUserId(req) {
  return req.user?.userId ?? req.user?.id;
}

export async function listAttempts(req, res) {
  try {
    const attempts = await service.listAssessmentAttempts(
      getUserId(req),
      req.params.id
    );

    res.json({ attempts });
  } catch (error) {
    handleError(res, error);
  }
}

export async function gradeAnswer(req, res) {
  try {
    const result = await service.gradeDescriptiveAnswer(
      getUserId(req),
      req.params.answerId,
      req.body.marksAwarded,
      req.body.feedback
    );

    res.json({
      message: "Answer evaluated successfully.",
      result,
    });
  } catch (error) {
    handleError(res, error);
  }
}