import articleService from "../articles/article.service.js";

async function createArticle(req, res, next) {
  try {
    const article = await articleService.createArticle(
      req.body,
      req.user.userId
    );
    res.status(201).json(article);
  } catch (err) {
    next(err);
  }
}

async function getAllArticles(req, res, next) {
  try {
    const result = await articleService.getAllArticles(
      req.query,
      req.user?.userId
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

async function getArticleBySlug(req, res, next) {
  try {
    const article = await articleService.getArticleBySlug(
      req.params.slug,
      req.user?.userId
    );
    res.status(200).json(article);
  } catch (err) {
    next(err);
  }
}

async function updateArticle(req, res, next) {
  try {
    const article = await articleService.updateArticle(
      req.params.slug,
      req.body,
      req.user.userId
    );
    res.status(200).json(article);
  } catch (err) {
    next(err);
  }
}

async function deleteArticle(req, res, next) {
  try {
    await articleService.deleteArticle(req.params.slug, req.user.userId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export default {
  createArticle,
  getAllArticles,
  getArticleBySlug,
  updateArticle,
  deleteArticle,
};
