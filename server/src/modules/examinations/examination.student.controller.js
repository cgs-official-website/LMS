import * as service from "./examination.student.service.js";

function getUserId(req) {
  return req.user?.userId ?? req.user?.id;
}

function handleError(res, error) {
  return res.status(error.status || 500).json({
    message: error.message || "Something went wrong.",
  });
}

export async function list(req, res) {
  try {
    const assessments = await service.studentListAssessments(getUserId(req));
    res.json({ assessments });
  } catch (error) {
    handleError(res, error);
  }
}

export async function start(req, res) {
  try {
    const result = await service.startAssessment(
      getUserId(req),
      req.params.id
    );

    res.json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function submit(req, res) {
  try {
    const result = await service.submitAssessment(
      getUserId(req),
      req.params.attemptId,
      req.body.answers
    );

    res.json({
      message: "Assessment submitted successfully.",
      attempt: result,
    });
  } catch (error) {
    handleError(res, error);
  }
}

export async function results(req, res) {
  try {
    const results = await service.studentGetResults(getUserId(req));
    res.json({ results });
  } catch (error) {
    handleError(res, error);
  }
}