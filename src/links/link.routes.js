import express from "express";
import validate from "../middleware/validate.js";
import authenticate from "../middleware/authenticate.js";
import { createLinkSchema, codeParamSchema } from "./link.validation.js";
import linkController from "./link.controller.js";
import { createLinkLimiter } from "../middleware/rateLimiters.js";

export const linkRouter = express.Router();
linkRouter.post(
  "/",
  authenticate,
  validate(createLinkSchema),
  linkController.createLink
);

export const redirectRouter = express.Router();
redirectRouter.get(
  "/:code",
  validate(codeParamSchema, "params"),
  linkController.redirectToOriginal
);

linkRouter.post(
  "/",
  createLinkLimiter,
  authenticate,
  validate(createLinkSchema),
  linkController.createLink
);

export default linkRouter;