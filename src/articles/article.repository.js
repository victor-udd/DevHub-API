import prisma from "../config/prismaClient.js";

async function create(data) {
  return prisma.articles.create({ data });
}

async function findBySlug(slug) {
  return prisma.articles.findUnique({ where: { slug } });
}

async function findAll({ page, limit, search, viewerId }) {
  const skip = (page - 1) * limit;

  const visibility = viewerId
    ? { OR: [{ published: true }, { user_id: viewerId }] }
    : { published: true };

  const searchFilter = search
    ? {
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { content: { contains: search, mode: "insensitive" } },
        ],
      }
    : {};

  const where = { AND: [visibility, searchFilter] };

  const [articles, total] = await Promise.all([
    prisma.articles.findMany({
      where,
      skip,
      take: limit,
      orderBy: { created_at: "desc" },
    }),
    prisma.articles.count({ where }),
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
