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

const router = express.Router();

router.post("/", validate(createUserSchema), usersController.createUser);
router.post("/login", validate(loginSchema), usersController.loginUser);

router.get("/", usersController.getAllUsers);
router.get(
  "/:id",
  authenticate, validate(idParamSchema, "params"),
  usersController.getUserById
);

router.patch(
  "/:id",
  authenticate,
  validate(idParamSchema, "params"),
  authenticate,
  validate(updateUserSchema, "body"),
  usersController.updateUser
);

router.delete(
  "/:id",
  authenticate,
  validate(idParamSchema, "params"),
  usersController.deleteUser
);

export default router;
