import * as service from "./mistakes.service.js";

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

export const getMistakes = handle((req) =>
  service.getMistakes(req.user.id, req.query)
);

export const getMistakeDetails = handle((req) =>
  service.getMistakeDetails(
    req.user.id,
    req.params.id
  )
);

export const updateMistakeCategory = handle((req) =>
  service.updateMistakeCategory(
    req.user.id,
    req.params.id,
    req.body.category
  )
);

export const practiceMistake = handle((req) =>
  service.practiceMistake(
    req.user.id,
    req.params.id,
    req.body.answer
  )
);