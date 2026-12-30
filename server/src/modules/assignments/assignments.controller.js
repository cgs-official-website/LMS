import * as service from "./assignments.service.js";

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

export const teacherListAssignments = handle((req) =>
  service.teacherListAssignments(req.user.id)
);

export const teacherCreateAssignment = handle(
  (req) =>
    service.teacherCreateAssignment(req.user.id, req.body),
  201
);

export const teacherUpdateAssignment = handle((req) =>
  service.teacherUpdateAssignment(
    req.user.id,
    req.params.id,
    req.body
  )
);

export const teacherDeleteAssignment = handle((req) =>
  service.teacherDeleteAssignment(
    req.user.id,
    req.params.id
  )
);

export const teacherListSubmissions = handle((req) =>
  service.teacherListSubmissions(
    req.user.id,
    req.params.id
  )
);

export const teacherGradeSubmission = handle((req) => {
  if (
    req.body.marksAwarded === undefined ||
    req.body.marksAwarded === null ||
    req.body.marksAwarded === ""
  ) {
    throw Object.assign(
      new Error("Marks are required"),
      { status: 400 }
    );
  }

  return service.teacherGradeSubmission(
    req.user.id,
    req.params.submissionId,
    req.body
  );
});

export const studentListAssignments = handle((req) =>
  service.studentListAssignments(req.user.id)
);

export const studentSubmitAssignment = handle((req) => {
  return service.studentSubmitAssignment(
    req.user.id,
    req.params.id,
    req.body.content
  );
}, 201);