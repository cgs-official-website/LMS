import * as service from "./courses.service.js";

function handle(callback, status = 200) {
  return async (req, res, next) => {
    try {
      const result = await callback(req);
      res.status(status).json(result);
    } catch (error) {
      next(error);
    }
  };
}

export const getAssignedClasses = handle((req) =>
  service.getAssignedClasses(req.user.id)
);

export const listCourses = handle((req) =>
  service.listTeacherCourses(req.user.id)
);

export const createCourse = handle(
  (req) => service.createTeacherCourse(req.user.id, req.body),
  201
);

export const updateCourse = handle((req) =>
  service.updateTeacherCourse(
    req.user.id,
    req.params.id,
    req.body
  )
);

export const addChapter = handle(
  (req) =>
    service.addChapter(
      req.user.id,
      req.params.id,
      req.body.title
    ),
  201
);

export const addLesson = handle(
  (req) =>
    service.addCourseLesson(
      req.user.id,
      req.params.chapterId,
      req.body
    ),
  201
);

export const addMaterial = handle(
  (req) =>
    service.addCourseMaterial(
      req.user.id,
      req.params.lessonId,
      req.body
    ),
  201
);

export const publishCourse = handle((req) =>
  service.publishCourse(req.user.id, req.params.id)
);

export const deleteCourse = handle((req) =>
  service.deleteTeacherCourse(req.user.id, req.params.id)
);

export const studentCourses = handle((req) =>
  service.listStudentCourses(req.user.id)
);