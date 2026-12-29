import * as service from "./content.service.js";

function httpError(message, status) {
  return Object.assign(new Error(message), { status });
}

// Makes sure required body fields are present and not blank
function requireFields(body, fields) {
  const missing = fields.filter((f) => !body?.[f] || !String(body[f]).trim());
  if (missing.length) {
    throw httpError(`Required: ${missing.join(", ")}`, 400);
  }
}

// Wraps a service call so errors go to the error middleware
function handle(fn, status = 200) {
  return async (req, res, next) => {
    try {
      const result = await fn(req);
      res.status(status).json(result);
    } catch (err) {
      next(err);
    }
  };
}

// ---------- Teacher ----------

export const teacherListLessons = handle((req) =>
  service.teacherListLessons(req.user.id)
);

export const teacherCreateLesson = handle((req) => {
  requireFields(req.body, ["teachingId", "title", "content"]);
  return service.teacherCreateLesson(req.user.id, req.body);
}, 201);

export const teacherDeleteLesson = handle((req) =>
  service.teacherDeleteLesson(req.user.id, req.params.id)
);

export const teacherListAssignments = handle((req) =>
  service.teacherListAssignments(req.user.id)
);

export const teacherCreateAssignment = handle((req) => {
  requireFields(req.body, ["teachingId", "title", "description"]);
  return service.teacherCreateAssignment(req.user.id, req.body);
}, 201);

export const teacherListSubmissions = handle((req) =>
  service.teacherListSubmissions(req.user.id, req.params.id)
);

// ---------- Student ----------

export const studentListLessons = handle((req) =>
  service.studentListLessons(req.user.id)
);

export const studentListAssignments = handle((req) =>
  service.studentListAssignments(req.user.id)
);

export const studentSubmitAssignment = handle((req) => {
  requireFields(req.body, ["content"]);
  return service.studentSubmitAssignment(req.user.id, req.params.id, req.body.content);
}, 201);

export const teacherUpdateAssignment = handle((req) => {
  requireFields(req.body, ["title", "description"]);

  return service.teacherUpdateAssignment(
    req.user.id,
    req.params.id,
    req.body
  );
});

export const teacherDeleteAssignment = handle((req) =>
  service.teacherDeleteAssignment(req.user.id, req.params.id)
);

export const teacherGradeSubmission = handle((req) => {
  if (
    req.body.marksAwarded === undefined ||
    req.body.marksAwarded === null ||
    req.body.marksAwarded === ""
  ) {
    throw httpError("Marks are required", 400);
  }

  return service.teacherGradeSubmission(
    req.user.id,
    req.params.submissionId,
    req.body
  );
});