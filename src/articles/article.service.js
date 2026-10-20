import articleRepository from "./article.repository.js";
import slugify from "../utils/slugify.js";
import AppError from "../utils/appError.js";
import cache, { TTL_SECONDS } from "../utils/cache.js";

async function invalidateArticleCache(slug) {
  if (slug) await cache.del(`articles:slug:${slug}`);
  await cache.deleteByPrefix("articles:list:");
}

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

  const article = await articleRepository.create({/* ...as before... */});
  await invalidateArticleCache();
  return article;
}

async function getAllArticles(query, viewerId) {
  const pageNum = Number(query?.page) || 1;
  const limitNum = Number(query?.limit) || 10;
  const search = query?.search;

  const cacheKey = `articles:list:${pageNum}:${limitNum}:${(search ?? "").toLowerCase()}`;
  if (!viewerId) {
    const cached = await cache.getJSON(cacheKey);
    if (cached) return cached;
  }

  const { articles, total } = await articleRepository.findAll({
    page: pageNum,
    limit: limitNum,
    search,
    viewerId,
  });

  const result = {
    data: articles,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  };

  if (!viewerId) await cache.setJSON(cacheKey, result, TTL_SECONDS);
  return result;
}

async function getArticleBySlug(slug, viewerId) {
  const cacheKey = `articles:slug:${slug}`;
  if (!viewerId) {
    const cached = await cache.getJSON(cacheKey);
    if (cached) return cached;
  }

  const article = await articleRepository.findBySlug(slug);
  if (!article || (!article.published && article.user_id !== viewerId)) {
    throw new AppError("Article not found", 404);
  }

  if (!viewerId && article.published)
    await cache.setJSON(cacheKey, article, TTL_SECONDS);
  return article;
}

async function updateArticle(slug, fields, userId) {
  const article = await articleRepository.findBySlug(slug);
  if (!article) throw new AppError("Article not found", 404);
  if (article.user_id !== userId)
    throw new AppError("Forbidden: you can only edit your own articles", 403);

  return articleRepository.updateBySlug(slug, fields);

  const updated = await articleRepository.updateBySlug(slug, fields);
  await invalidateArticleCache(slug);
  return updated;
}

async function deleteArticle(slug, userId) {
  const article = await articleRepository.findBySlug(slug);
  if (!article) throw new AppError("Article not found", 404);
  if (article.user_id !== userId)
    throw new AppError("Forbidden: you can only delete your own articles", 403);

  await articleRepository.deleteBySlug(slug);

  await articleRepository.deleteBySlug(slug);
  await invalidateArticleCache(slug);
}

export default {
  createArticle,
  getAllArticles,
  getArticleBySlug,
  updateArticle,
  deleteArticle,
};
