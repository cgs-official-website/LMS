export function errorHandler(err, req, res, next) {
  console.error("API Error:", err.message);

  const statusCode = err.status || 500;

  res.status(statusCode).json({
    message:
      statusCode === 500
        ? "Something went wrong. Please try again later."
        : err.message,
  });
}