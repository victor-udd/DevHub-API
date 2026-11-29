import "dotenv/config";
import rateLimit from "express-rate-limit";
import AppError from "../utils/appError.js";

function makeLimiter({ windowMs, limit, message }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (req, res, next) => next(new AppError(message, 429)),
  });
}

export const generalLimiter = makeLimiter({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000,
  limit: Number(process.env.RATE_LIMIT_MAX) || 1000,
  message: "Too many requests, slow down",
});

export const createLinkLimiter = makeLimiter({
  windowMs: 60_000,
  limit: Number(process.env.LINK_CREATE_LIMIT) || 10,
  message: "Too many links created, try again in a minute",
});

export const loginLimiter = makeLimiter({
  windowMs: 15 * 60_000,
  limit: Number(process.env.LOGIN_LIMIT) || 20,
  message: "Too many login attempts, try again later",
});
