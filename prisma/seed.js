import prisma from "../src/config/prismaClient.js";

async function main() {
  const user = await prisma.users.upsert({
    where: { email: "victor@example.com" },
    update: {},
    create: {
      username: "devuser",
      email: "victor@example.com",
      password: "placeholder_hash",
    },
  });
  console.log("Seeded:", user);
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
