import express from "express";
import validate from "../middleware/validate.js";
import authenticate from "../middleware/authenticate.js";
import idempotency from "../middleware/idempotency.js";
import {
  createResourceSchema,
  resourceQuerySchema,
  resourceIdParamSchema,
} from "./resource.validation.js";
import resourceController from "./resource.controller.js";

const router = express.Router();

router.post(
  "/",
  authenticate,
  idempotency,
  validate(createResourceSchema),
  resourceController.createResource
);
router.get(
  "/",
  authenticate,
  validate(resourceQuerySchema, "query"),
  resourceController.getResources
);
router.delete(
  "/:id",
  authenticate,
  validate(resourceIdParamSchema, "params"),
  resourceController.deleteResource
);

export default router;
