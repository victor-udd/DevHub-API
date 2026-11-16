import express from "express";
import validate from "../middleware/validate.js";
import {
  createUserSchema,
  idParamSchema,
  loginSchema,
  refreshTokenSchema,
  updateUserSchema,
} from "./users.validation.js";
import usersController from "./users.controller.js";
import authenticate from "../middleware/authenticate.js";
import authorizeOwner from "../middleware/authorizeOwner.js";
import { loginLimiter } from "../middleware/rateLimiters.js";

const router = express.Router();

router.post(
  "/register",
  validate(createUserSchema),
  usersController.createUser
);
router.post(
  "/login",
  loginLimiter,
  validate(loginSchema),
  usersController.loginUser
);

router.post(
  "/refresh-token",
  validate(refreshTokenSchema),
  usersController.refresh
);
router.post("/logout", validate(refreshTokenSchema), usersController.logout);
router.post("/logout-all", authenticate, usersController.logoutAll);

// private: it lists every account's email
router.get("/", authenticate, usersController.getAllUsers);

router.get(
  "/:id",
  authenticate,
  validate(idParamSchema, "params"),
  authorizeOwner,
  usersController.getUserById
);

router.patch(
  "/:id",
  authenticate,
  validate(idParamSchema, "params"),
  authorizeOwner,
  validate(updateUserSchema, "body"),
  usersController.updateUser
);

router.delete(
  "/:id",
  authenticate,
  validate(idParamSchema, "params"),
  authorizeOwner,
  usersController.deleteUser
);

export default router;
