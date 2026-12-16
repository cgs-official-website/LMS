import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const prisma = new PrismaClient();

const migrationName =
  "20261215103755_add_assignment_grading";

try {
  const migrationSQL = await readFile(
    "./prisma/migrations/20261215103755_add_assignment_grading/migration.sql",
    "utf8"
  );

  const newChecksum = createHash("sha256")
    .update(migrationSQL)
    .digest("hex");

  const existing = await prisma.$queryRaw`
    SELECT migration_name, checksum
    FROM "_prisma_migrations"
    WHERE migration_name = ${migrationName}
      AND finished_at IS NOT NULL
      AND rolled_back_at IS NULL
  `;

  if (existing.length !== 1) {
    throw new Error(
      `Expected one applied migration, found ${existing.length}`
    );
  }

  console.log("Previous checksum:", existing[0].checksum);
  console.log("New checksum:", newChecksum);

  await prisma.$executeRaw`
    UPDATE "_prisma_migrations"
    SET checksum = ${newChecksum}
    WHERE migration_name = ${migrationName}
      AND finished_at IS NOT NULL
      AND rolled_back_at IS NULL
  `;

  console.log("Migration checksum updated successfully.");

} catch (error) {
  console.error("Repair failed:", error);
} finally {
  await prisma.$disconnect();
}