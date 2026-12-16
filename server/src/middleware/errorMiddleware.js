export function errorHandler(err, req, res, next) {
  console.error("API Error:", err);

  const statusCode = err.status || err.statusCode || 500;

  res.status(statusCode).json({
    message:
      statusCode === 500
        ? "Something went wrong. Please try again later."
        : err.message || "Server error",
  });
}