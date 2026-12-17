import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

try {
  const tables = await prisma.$queryRawUnsafe(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name IN ('ResourceDocument', 'ResourceChunk')
  `);

  console.log("RAG TABLES:", tables);
} catch (error) {
  console.error(error);
} finally {
  await prisma.$disconnect();
}
