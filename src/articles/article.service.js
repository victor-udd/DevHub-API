import articleRepository from "./article.repository.js";
import slugify from "../utils/slugify.js";
import cache, { TTL_SECONDS } from "../utils/cache.js";
import {
  ArticleNotFoundError,
  ForbiddenError,
  SlugTakenError,
} from "../utils/errors.js";

async function invalidateArticleCache(slug) {
  if (slug) await cache.del(`articles:slug:${slug}`);
  await cache.deleteByPrefix("articles:list:");
}

async function createArticle({ title, content, published }, userId) {
  const baseSlug = slugify(title);
  const existing = await articleRepository.findBySlug(baseSlug);
  if (existing) throw new SlugTakenError();

  const article = await articleRepository.create({
    title,
    content,
    slug: baseSlug,
    published: published ?? false,
    user_id: userId,
  });
  await invalidateArticleCache();
  return article;
}

async function getAllArticles(query, viewerId) {
  const pageNum = Number(query?.page) || 1;
  const limitNum = Number(query?.limit) || 10;
  const search = query?.search;

  const cacheKey = `articles:list:${pageNum}:${limitNum}:${(search ?? "").toLowerCase()}`;
  // signed-in viewers can see their own drafts, so never serve them cached data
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
    throw new ArticleNotFoundError();
  }

  // drafts are never cached
  if (!viewerId && article.published) {
    await cache.setJSON(cacheKey, article, TTL_SECONDS);
  }
  return article;
}

async function updateArticle(slug, fields, userId) {
  const article = await articleRepository.findBySlug(slug);
  if (!article) throw new ArticleNotFoundError();
  if (article.user_id !== userId) {
    throw new ForbiddenError("Forbidden: you can only edit your own articles");
  }

  // a new title means a new slug, otherwise old links keep resolving
  const data = { ...fields };
  if (fields.title && fields.title !== article.title) {
    const newSlug = slugify(fields.title);
    const taken = await articleRepository.findBySlug(newSlug);
    if (taken && taken.id !== article.id) throw new SlugTakenError();
    data.slug = newSlug;
  }

  const updated = await articleRepository.updateBySlug(slug, data);
  await invalidateArticleCache(slug);
  if (data.slug && data.slug !== slug) await invalidateArticleCache(data.slug);
  return updated;
}

async function deleteArticle(slug, userId) {
  const article = await articleRepository.findBySlug(slug);
  if (!article) throw new ArticleNotFoundError();
  if (article.user_id !== userId) {
    throw new ForbiddenError(
      "Forbidden: you can only delete your own articles"
    );
  }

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
