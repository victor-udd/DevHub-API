import express from "express";
import validate from "../middleware/validate.js";
import {
  createUserSchema,
  idParamSchema,
  updateUserSchema,
} from "./users.validation.js";
import usersController from "./users.controller.js";

const router = express.Router();

router.post("/", validate(createUserSchema), usersController.createUser);
router.get("/", usersController.getEveryUser);

router.get("/:id", validate(idParamSchema, "params"), usersController.getUserById);
router.patch(
  "/:id",
  validate(idParamSchema, "params"),
  validate(updateUserSchema, "body"),
  usersController.updateUser
);
router.delete("/:id", validate(idParamSchema, 'params'), usersController.deleteUser);

export default router;
