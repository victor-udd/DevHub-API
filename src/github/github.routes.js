import express from "express";
import validate from "../middleware/validate.js";
import authenticate from "../middleware/authenticate.js";
import { githubQuerySchema } from "./github.validation.js";
import githubController from "./github.controller.js";

const router = express.Router();
router.get(
  "/activity",
  authenticate,
  validate(githubQuerySchema, "query"),
  githubController.getActivity
);

export default router;
