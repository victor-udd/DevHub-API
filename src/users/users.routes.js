import express from "express";
const router = express.Router();
import validate from "../middleware/validate.js";
import { createUserSchema } from "../validation/users.validation.js";
import usersController from "./users.controller.js";

router.post("/", validate(createUserSchema), usersController.createUser);

export default router;