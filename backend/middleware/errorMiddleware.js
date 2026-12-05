export const notFoundHandler = (req, res) => {
  return res.status(404).json({ message: "Route not found" });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err?.type === "entity.parse.failed" || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({ message: "Invalid JSON payload" });
  }

  if (err?.type === "entity.too.large") {
    return res.status(413).json({ message: "Request payload too large" });
  }

  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ message: "File too large. Maximum size is 5MB." });
  }

  if (
    err?.code === "LIMIT_FILE_COUNT" ||
    err?.code === "LIMIT_UNEXPECTED_FILE" ||
    err?.code === "INVALID_FILE_TYPE"
  ) {
    return res.status(400).json({
      message: err.message || "Invalid file upload.",
    });
  }

  if (err?.name === "ValidationError") {
    return res.status(400).json({ message: "Validation failed." });
  }

  if (err?.name === "CastError") {
    return res.status(400).json({ message: "Invalid resource identifier." });
  }

  if (err?.code === 11000) {
    return res.status(409).json({ message: "Resource already exists." });
  }

  if (err?.message === "Not allowed by CORS") {
    return res.status(403).json({ message: "Origin not allowed by CORS policy." });
  }

  // Log server-side error class without exposing raw stack traces or secrets to clients
  console.error(`[error] ${err?.name || "Error"}: ${err?.message || "Unknown error"}`);

  const statusCode =
    Number.isInteger(err?.status) && err.status >= 400 && err.status < 600
      ? err.status
      : 500;

  return res.status(statusCode).json({
    message: statusCode !== 500 ? err.message : "Internal server error",
  });
};
