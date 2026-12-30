-- AlterTable
ALTER TABLE "Institution" ADD COLUMN     "studentEmailDomain" TEXT,
ADD COLUMN     "studentEmailFormat" TEXT NOT NULL DEFAULT '{rollNumber}',
ADD COLUMN     "teacherEmailDomain" TEXT,
ADD COLUMN     "teacherEmailFormat" TEXT NOT NULL DEFAULT '{firstname}.{lastname}';

-- AlterTable
ALTER TABLE "StudentProfile" ADD COLUMN     "academicYear" TEXT;

-- CreateTable
CREATE TABLE "PeopleImportHistory" (
    "id" TEXT NOT NULL,
    "institutionId" TEXT NOT NULL,
    "importType" TEXT NOT NULL,
    "fileName" TEXT,
    "totalRecords" INTEGER NOT NULL DEFAULT 0,
    "successCount" INTEGER NOT NULL DEFAULT 0,
    "failedCount" INTEGER NOT NULL DEFAULT 0,
    "errorReport" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PeopleImportHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentPromotionHistory" (
    "id" TEXT NOT NULL,
    "institutionId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "fromSectionId" TEXT,
    "toSectionId" TEXT,
    "fromYear" TEXT,
    "toYear" TEXT NOT NULL,
    "promotedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudentPromotionHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PeopleImportHistory_institutionId_createdAt_idx" ON "PeopleImportHistory"("institutionId", "createdAt");

-- CreateIndex
CREATE INDEX "StudentPromotionHistory_institutionId_promotedAt_idx" ON "StudentPromotionHistory"("institutionId", "promotedAt");

-- CreateIndex
CREATE INDEX "StudentPromotionHistory_studentId_idx" ON "StudentPromotionHistory"("studentId");
