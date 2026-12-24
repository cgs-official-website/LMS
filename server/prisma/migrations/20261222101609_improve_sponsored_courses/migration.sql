-- AlterTable
ALTER TABLE "SponsorshipCourse" ADD COLUMN     "eligibleDepartmentIds" JSONB,
ADD COLUMN     "eligibleSectionIds" JSONB,
ADD COLUMN     "teachersEnabled" BOOLEAN NOT NULL DEFAULT true;
