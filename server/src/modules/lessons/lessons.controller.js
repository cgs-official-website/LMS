import * as service from "./lessons.service.js";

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
      !body?.[field] ||
      !String(body[field]).trim()
  );

  if (missing.length) {
    const error = new Error(
      `Required fields: ${missing.join(", ")}`
    );

    error.status = 400;
    throw error;
  }
}

// Teacher
export const teacherListLessons = handle((req) =>
  service.teacherListLessons(req.user.id)
);

export const teacherCreateLesson = handle((req) => {
  requireFields(req.body, [
    "teachingId",
    "title",
    "content",
  ]);

  return service.teacherCreateLesson(
    req.user.id,
    req.body
  );
}, 201);

export const teacherUpdateLesson = handle((req) => {
  requireFields(req.body, ["title", "content"]);

  return service.teacherUpdateLesson(
    req.user.id,
    req.params.id,
    req.body
  );
});

export const teacherDeleteLesson = handle((req) =>
  service.teacherDeleteLesson(
    req.user.id,
    req.params.id
  )
);

// Student
export const studentListLessons = handle((req) =>
  service.studentListLessons(req.user.id)
);

export const studentCompleteLesson = handle((req) =>
  service.studentCompleteLesson(
    req.user.id,
    req.params.id
  )
);