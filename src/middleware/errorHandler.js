import AppError from "../utils/appError.js";
import { configDotenv } from "dotenv";

function errorHandler(err, req, res, next) {
  const isOperational =
    err instanceof AppError || (err && err.status && err.message);
  const status = (err && err.status) || 500;
  const message = (err && err.message) || "Something went wrong";

  if (!isOperational) {
    console.error("Unexpected error:", err);
  } else {
    console.error("Operational error:", err.message);
  }

  const payload = { error: message };
  if (process.env.NODE_ENV !== "production" && err && err.stack)
    payload.stack = err.stack;

  res.status(status).json(payload);
}

export default errorHandler;
