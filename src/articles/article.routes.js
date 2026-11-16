import express from "express";
import validate from "../middleware/validate.js";
import authenticate from "../middleware/authenticate.js";
import idempotency from "../middleware/idempotency.js";
import {
  createArticleSchema,
  updateArticleSchema,
  paginationSchema,
  slugParamSchema,
} from "./article.validation.js";
import articleController from "./article.controller.js";
import optionalAuthenticate from "../middleware/optionalAuthenticate.js";

const router = express.Router();

router.post(
  "/",
  authenticate,
  idempotency,
  validate(createArticleSchema),
  articleController.createArticle
);

router.get(
  "/",
  optionalAuthenticate,
  validate(paginationSchema, "query"),
  articleController.getAllArticles
);

router.get(
  "/:slug",
  optionalAuthenticate,
  validate(slugParamSchema, "params"),
  articleController.getArticleBySlug
);

router.patch(
  "/:slug",
  authenticate,
  validate(slugParamSchema, "params"),
  validate(updateArticleSchema, "body"),
  articleController.updateArticle
);

router.delete(
  "/:slug",
  authenticate,
  validate(slugParamSchema, "params"),
  articleController.deleteArticle
);

export default router;
