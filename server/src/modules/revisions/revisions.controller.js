import * as service from "./revisions.service.js";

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

export const getStudentRevisionTasks = handle((req) =>
  service.getStudentRevisionTasks(req.user.id)
);

export const getRevisionQuiz = handle((req) =>
  service.getRevisionQuiz(
    req.user.id,
    req.params.id
  )
);

export const submitRevisionQuiz = handle((req) =>
  service.submitRevisionQuiz(
    req.user.id,
    req.params.id,
    req.body.answers
  )
);