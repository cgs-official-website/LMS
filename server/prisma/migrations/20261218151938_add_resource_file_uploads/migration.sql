-- AlterTable
ALTER TABLE "ResourceDocument" ADD COLUMN     "description" TEXT,
ADD COLUMN     "filePath" TEXT,
ADD COLUMN     "fileSize" INTEGER,
ADD COLUMN     "mimeType" TEXT,
ADD COLUMN     "originalName" TEXT,
ADD COLUMN     "storedName" TEXT;

-- CreateIndex
CREATE INDEX "ResourceDocument_teachingId_createdAt_idx" ON "ResourceDocument"("teachingId", "createdAt");
