import prisma from "../config/prismaClient.js";

async function create(data) {
  return prisma.resources.create({ data });
}

async function findAll({ userId, page, limit, search, tags }) {
  const where = {
    user_id: userId,
    ...(search && {
      OR: [
        { title: { contains: search, mode: "insensitive" } },
        { url: { contains: search, mode: "insensitive" } },
      ],
    }),
    ...(tags?.length && { tags: { hasEvery: tags } }),
  };

  const [resources, total] = await Promise.all([
    prisma.resources.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { created_at: "desc" },
    }),
    prisma.resources.count({ where }),
  ]);

  return { resources, total };
}

async function findByIdForUser(id, userId) {
  return prisma.resources.findFirst({ where: { id, user_id: userId } });
}

async function deleteById(id) {
  return prisma.resources.delete({ where: { id } });
}

export default { create, findAll, findByIdForUser, deleteById };
