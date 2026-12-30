import * as service from "./public-learning.service.js";

const handleError = (res, error) => {
  const message = error.message || "Something went wrong.";

  const status = [
    "Course not found.",
    "Course not found or not available.",
    "Lesson not found.",
    "You are not enrolled in this course.",
  ].includes(message)
    ? 404
    : 400;

  return res.status(status).json({
    success: false,
    message,
  });
};

export const getCatalog = async (req, res) => {
  try {
    const courses = await service.getCatalog(
      req.user.id,
      req.query.search || ""
    );

    res.json({ success: true, courses });
  } catch (error) {
    handleError(res, error);
  }
};

export const getMyLearning = async (req, res) => {
  try {
    const enrollments = await service.getMyLearning(req.user.id);

    res.json({
      success: true,
      enrollments,
      learning: enrollments.filter(
        (item) => item.status === "LEARNING"
      ),
      completed: enrollments.filter(
        (item) => item.status === "COMPLETED"
      ),
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const getWishlist = async (req, res) => {
  try {
    const wishlist = await service.getWishlist(req.user.id);

    res.json({ success: true, wishlist });
  } catch (error) {
    handleError(res, error);
  }
};

export const enrollCourse = async (req, res) => {
  try {
    const enrollment = await service.enrollCourse(
      req.user.id,
      req.params.courseId
    );

    res.status(201).json({
      success: true,
      message: "Successfully enrolled in course.",
      enrollment,
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const toggleWishlist = async (req, res) => {
  try {
    const result = await service.toggleWishlist(
      req.user.id,
      req.params.courseId
    );

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const updateLessonProgress = async (req, res) => {
  try {
    const completed = req.body.completed;

    if (typeof completed !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "completed must be true or false.",
      });
    }

    const progress = await service.updateLessonProgress(
      req.user.id,
      req.params.lessonId,
      completed
    );

    res.json({
      success: true,
      progress,
    });
  } catch (error) {
    handleError(res, error);
  }
};

export const getCertificates = async (req, res) => {
  try {
    const certificates = await service.getCertificates(req.user.id);

    res.json({
      success: true,
      certificates,
    });
  } catch (error) {
    handleError(res, error);
  }
};