-- CreateEnum
CREATE TYPE "SponsorshipStatus" AS ENUM ('REQUESTED', 'QUOTED', 'PAID', 'REJECTED');

-- AlterTable
ALTER TABLE "PublicCourseEnrollment" ADD COLUMN     "sponsorshipId" TEXT;

-- CreateTable
CREATE TABLE "SponsorshipRequest" (
    "id" TEXT NOT NULL,
    "institutionId" TEXT NOT NULL,
    "status" "SponsorshipStatus" NOT NULL DEFAULT 'REQUESTED',
    "seats" INTEGER NOT NULL,
    "note" TEXT,
    "amount" DOUBLE PRECISION,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SponsorshipRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SponsorshipCourse" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,

    CONSTRAINT "SponsorshipCourse_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SponsorshipRequest_institutionId_status_idx" ON "SponsorshipRequest"("institutionId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "SponsorshipCourse_requestId_courseId_key" ON "SponsorshipCourse"("requestId", "courseId");

-- AddForeignKey
ALTER TABLE "PublicCourseEnrollment" ADD CONSTRAINT "PublicCourseEnrollment_sponsorshipId_fkey" FOREIGN KEY ("sponsorshipId") REFERENCES "SponsorshipRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SponsorshipRequest" ADD CONSTRAINT "SponsorshipRequest_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SponsorshipCourse" ADD CONSTRAINT "SponsorshipCourse_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "SponsorshipRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SponsorshipCourse" ADD CONSTRAINT "SponsorshipCourse_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "PublicCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;
