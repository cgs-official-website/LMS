const DB_ERROR_CODES = new Set(["ETIMEDOUT", "ECONNREFUSED", "P1001", "P1002", "P2021"]);

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (!err.status && !err.statusCode && (DB_ERROR_CODES.has(err.code) || err.name === "PrismaClientInitializationError")) {
    console.error("Database Error:", err);
    return res.status(503).json({
      message: "Database unavailable. Ensure PostgreSQL is running and migrations are applied.",
    });
  }

  const statusCode = err.status || err.statusCode || 500;
  if (statusCode >= 500) {
    console.error("API Error:", err);
  } else {
    console.warn(`[HTTP ${statusCode}] ${req.method} ${req.originalUrl}: ${err.message || "Request rejected"}`);
  }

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
