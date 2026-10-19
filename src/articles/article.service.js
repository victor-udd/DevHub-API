import articleRepository from "./article.repository.js";
import slugify from "../utils/slugify.js";
import AppError from "../utils/appError.js";

async function createArticle({ title, content, published }, userId) {
  const baseSlug = slugify(title);
  const existing = await articleRepository.findBySlug(baseSlug);
  if (existing)
    throw new AppError("An article with this title already exists", 409);

  return articleRepository.create({
    title,
    content,
    slug: baseSlug,
    published: published ?? false,
    user_id: userId,
  });
}

async function getAllArticles(query, viewerId) {
  const pageNum = Number(query?.page) || 1;
  const limitNum = Number(query?.limit) || 10;

  const { articles, total } = await articleRepository.findAll({
    page: pageNum,
    limit: limitNum,
    search: query?.search,
    viewerId,
  });

  return {
    data: articles,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };
}

async function getArticleBySlug(slug, viewerId) {
  const article = await articleRepository.findBySlug(slug);
  if (!article || (!article.published && article.user_id !== viewerId)) {
    throw new AppError("Article not found", 404);
  }
  return article;
}

async function updateArticle(slug, fields, userId) {
  const article = await articleRepository.findBySlug(slug);
  if (!article) throw new AppError("Article not found", 404);
  if (article.user_id !== userId)
    throw new AppError("Forbidden: you can only edit your own articles", 403);

  return articleRepository.updateBySlug(slug, fields);
}

async function deleteArticle(slug, userId) {
  const article = await articleRepository.findBySlug(slug);
  if (!article) throw new AppError("Article not found", 404);
  if (article.user_id !== userId)
    throw new AppError("Forbidden: you can only delete your own articles", 403);

  await articleRepository.deleteBySlug(slug);
}

export default {
  createArticle,
  getAllArticles,
  getArticleBySlug,
  updateArticle,
  deleteArticle,
};
