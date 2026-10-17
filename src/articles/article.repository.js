import prisma from "../config/prismaClient.js";

async function create(data) {
  return prisma.articles.create({ data });
}

async function findBySlug(slug) {
  return prisma.articles.findUnique({ where: { slug } });
}

async function findAll({ page, limit }) {
  const skip = (page - 1) * limit;

  const [articles, total] = await Promise.all([
    prisma.articles.findMany({
      skip,
      take: limit,
      orderBy: { created_at: 'desc' },
    }),
    prisma.articles.count(),
  ]);

  return { articles, total };
}

async function updateBySlug(slug, data) {
  return prisma.articles.update({ where: { slug }, data });
}

async function deleteBySlug(slug) {
  return prisma.articles.delete({ where: { slug } });
}

export default { create, findBySlug, findAll, updateBySlug, deleteBySlug };
