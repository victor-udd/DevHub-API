import express from "express";
import validate from "../middleware/validate.js";
import {
  createUserSchema,
  idParamSchema,
  loginSchema,
  updateUserSchema,
} from "./users.validation.js";
import usersController from "./users.controller.js";
import authenticate from "../middleware/authenticate.js";
import authorizeOwner from "../middleware/authorizeOwner.js";

const router = express.Router();

router.post("/register", validate(createUserSchema), usersController.createUser);
router.post("/login", validate(loginSchema), usersController.loginUser);

router.get("/", usersController.getAllUsers);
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
