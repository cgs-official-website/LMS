const DB_ERROR_CODES = new Set(["ETIMEDOUT", "ECONNREFUSED", "P1001", "P1002", "P2021"]);

export function errorHandler(err, req, res, next) {
  console.error("API Error:", err);

  if (!err.status && !err.statusCode && (DB_ERROR_CODES.has(err.code) || err.name === "PrismaClientInitializationError")) {
    return res.status(503).json({
      message: "Database unavailable. Ensure PostgreSQL is running and migrations are applied.",
    });
  }

  const statusCode = err.status || err.statusCode || 500;

  res.status(statusCode).json({
    message:
      statusCode === 500
        ? "Something went wrong. Please try again later."
        : err.message || "Server error",
    ...(statusCode !== 500 && err.code ? { code: err.code } : {}),
    ...(statusCode !== 500 && err.expired ? { expired: true } : {}),
    ...(statusCode !== 500 && err.errors ? { errors: err.errors } : {}),
  });
}
