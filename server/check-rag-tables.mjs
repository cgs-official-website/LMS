import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

try {
  const migrations = await prisma.$queryRawUnsafe(`
    SELECT migration_name, started_at, finished_at, rolled_back_at
    FROM "_prisma_migrations"
    ORDER BY started_at ASC
  `);

  console.log("\n========== MIGRATION HISTORY ==========");
  console.table(migrations);

  const tables = await prisma.$queryRawUnsafe(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name
  `);

  console.log("\n========== DATABASE TABLES ==========");
  console.table(tables);
} catch (error) {
  console.error(error);
} finally {
  await prisma.$disconnect();
}