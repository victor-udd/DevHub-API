import prisma from "../config/prismaClient.js";

async function create(data) {
  return prisma.short_links.create({ data });
}

async function findByCode(code) {
  return prisma.short_links.findUnique({ where: { code } });
}

async function incrementClicks(id) {
  return prisma.short_links.update({
    where: { id },
    data: { clicks: { increment: 1 } },
  });
}

export default { create, findByCode, incrementClicks };
