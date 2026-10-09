import express from "express";
import validate from "../middleware/validate.js";
import authenticate from "../middleware/authenticate.js";
import { createArticleSchema } from "./article.validation.js";
import articleController from "./article.controller.js";
import { paginationSchema } from "./article.validation.js";
import { slugParamSchema } from "./article.validation.js";
import { log } from "node:console";

const router = express.Router();

router.post(
  "/",
  authenticate,
  validate(createArticleSchema),
  articleController.createArticle
);
router.get(
  "/",
  validate(paginationSchema, "query"),
  articleController.getAllArticles
);

router.get(
  "/:slug",
  validate(slugParamSchema, "params"),
  articleController.getArticleBySlug
);

export default router;
