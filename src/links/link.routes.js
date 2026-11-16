import express from "express";
import validate from "../middleware/validate.js";
import authenticate from "../middleware/authenticate.js";
import idempotency from "../middleware/idempotency.js";
import { createLinkSchema, codeParamSchema } from "./link.validation.js";
import linkController from "./link.controller.js";
import { createLinkLimiter } from "../middleware/rateLimiters.js";

export const linkRouter = express.Router();

export const redirectRouter = express.Router();
redirectRouter.get(
  "/:code",
  validate(codeParamSchema, "params"),
  linkController.redirectToOriginal
);

// the order matters: authenticate sets req.user, idempotency reads it
linkRouter.post(
  "/",
  createLinkLimiter,
  authenticate,
  idempotency,
  validate(createLinkSchema),
  linkController.createLink
);

export default linkRouter;
