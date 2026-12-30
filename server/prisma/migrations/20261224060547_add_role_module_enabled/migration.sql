-- AlterTable
ALTER TABLE "RolePermission" ADD COLUMN     "enabled" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "RolePermission_institutionId_idx" ON "RolePermission"("institutionId");
