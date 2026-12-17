import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

try {
  const tables = await prisma.$queryRawUnsafe(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name IN ('Assessment', 'AssessmentQuestion')
  `);

  console.log("ASSESSMENT TABLES:");
  console.table(tables);

} catch (error) {
  console.error(error);
} finally {
  await prisma.$disconnect();
}