import * as service from "./assessments.service.js";

function httpError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

function handle(fn, status = 200) {
  return async (req, res, next) => {
    try {
      const result = await fn(req);
      res.status(status).json(result);
    } catch (error) {
      next(error);
    }
  };
}

function requireFields(body, fields) {
  const missing = fields.filter(
    (field) =>
      body?.[field] === undefined ||
      body?.[field] === null ||
      String(body[field]).trim() === ""
  );

  if (missing.length) {
    throw httpError(`Required fields: ${missing.join(", ")}`);
  }
}

// Teacher controllers

export const teacherListAssessments = handle((req) =>
  service.teacherListAssessments(req.user.id)
);

export const teacherCreateAssessment = handle((req) => {
  requireFields(req.body, [
    "title",
    "teachingId",
    "durationMinutes",
    "questions",
  ]);

  return service.teacherCreateAssessment(req.user.id, req.body);
}, 201);

export const teacherUpdateAssessment = handle((req) => {
  requireFields(req.body, [
    "title",
    "teachingId",
    "durationMinutes",
    "questions",
  ]);

  return service.teacherUpdateAssessment(
    req.user.id,
    req.params.id,
    req.body
  );
});

export const teacherPublishAssessment = handle((req) =>
  service.teacherPublishAssessment(req.user.id, req.params.id)
);

export const teacherDeleteAssessment = handle((req) =>
  service.teacherDeleteAssessment(req.user.id, req.params.id)
);

export const teacherListAttempts = handle((req) =>
  service.teacherListAttempts(req.user.id, req.params.id)
);

export const teacherGradeAnswer = handle((req) => {
  if (req.body.marksAwarded === undefined) {
    throw httpError("Marks are required");
  }

  return service.teacherGradeAnswer(
    req.user.id,
    req.params.answerId,
    req.body
  );
});

// Student controllers

export const studentListAssessments = handle((req) =>
  service.studentListAssessments(req.user.id)
);

export const studentStartAssessment = handle((req) =>
  service.studentStartAssessment(req.user.id, req.params.id),
  201
);

export const studentSubmitAssessment = handle((req) => {
  if (!Array.isArray(req.body.answers)) {
    throw httpError("Answers must be provided as an array");
  }

  return service.studentSubmitAssessment(
    req.user.id,
    req.params.attemptId,
    req.body.answers
  );
});

export const studentAssessmentResults = handle((req) =>
  service.studentAssessmentResults(req.user.id)
);