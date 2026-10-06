import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const user = await prisma.users.upsert({
    where: { email: "victor@example.com" },
    update: {},
    create: {
      username: "devuser",
      email: "dev@example.com",
      password: "placeholder_hash",
    },
  });
  console.log("Seeded:", user);
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
