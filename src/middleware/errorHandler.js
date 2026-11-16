import AppError from "../utils/appError.js";
import logger from "../config/logger.js";

function errorHandler(err, req, res, next) {
  // the response already started (e.g. a streaming route): let Express clean up
  if (res.headersSent) return next(err);

  // Postgres (23505) and Prisma (P2002) unique violations
  const unique = err?.code === "23505" || err?.code === "P2002";
  const status = unique ? 409 : err?.status || err?.statusCode || 500;
  const operational =
    unique || err instanceof AppError || Boolean(err?.status && err?.message);
  const log = req.log || logger;

  if (status >= 500) log.error({ err }, "Unhandled error");
  else log.warn({ status, error: err?.message }, "Request failed");

  const message = unique
    ? "That value is already in use"
    : operational || process.env.NODE_ENV !== "production"
      ? err?.message
      : "Something went wrong";

  const payload = {
    error: message || "Something went wrong",
    requestId: req.id,
  };
  if (process.env.NODE_ENV !== "production" && err?.stack) {
    payload.stack = err.stack;
  }

  res.status(status).json(payload);
}

export default errorHandler;
