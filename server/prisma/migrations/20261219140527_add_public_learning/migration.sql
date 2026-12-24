-- CreateEnum
CREATE TYPE "PublicCourseStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PublicEnrollmentStatus" AS ENUM ('LEARNING', 'COMPLETED');

-- CreateTable
CREATE TABLE "PublicCourse" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "thumbnail" TEXT,
    "category" TEXT,
    "level" TEXT,
    "language" TEXT NOT NULL DEFAULT 'English',
    "price" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isFree" BOOLEAN NOT NULL DEFAULT true,
    "status" "PublicCourseStatus" NOT NULL DEFAULT 'DRAFT',
    "instructorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublicCourse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicCourseChapter" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "courseId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PublicCourseChapter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicCourseLesson" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "content" TEXT,
    "videoUrl" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "chapterId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PublicCourseLesson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicCourseEnrollment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "status" "PublicEnrollmentStatus" NOT NULL DEFAULT 'LEARNING',
    "enrolledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "PublicCourseEnrollment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicCourseWishlist" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PublicCourseWishlist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicCourseProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublicCourseProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicCourseCertificate" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "certificateNumber" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PublicCourseCertificate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PublicCourse_instructorId_idx" ON "PublicCourse"("instructorId");

-- CreateIndex
CREATE INDEX "PublicCourse_status_idx" ON "PublicCourse"("status");

-- CreateIndex
CREATE INDEX "PublicCourseChapter_courseId_idx" ON "PublicCourseChapter"("courseId");

-- CreateIndex
CREATE INDEX "PublicCourseLesson_chapterId_idx" ON "PublicCourseLesson"("chapterId");

-- CreateIndex
CREATE INDEX "PublicCourseEnrollment_userId_status_idx" ON "PublicCourseEnrollment"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PublicCourseEnrollment_userId_courseId_key" ON "PublicCourseEnrollment"("userId", "courseId");

-- CreateIndex
CREATE INDEX "PublicCourseWishlist_userId_idx" ON "PublicCourseWishlist"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PublicCourseWishlist_userId_courseId_key" ON "PublicCourseWishlist"("userId", "courseId");

-- CreateIndex
CREATE INDEX "PublicCourseProgress_userId_idx" ON "PublicCourseProgress"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PublicCourseProgress_userId_lessonId_key" ON "PublicCourseProgress"("userId", "lessonId");

-- CreateIndex
CREATE UNIQUE INDEX "PublicCourseCertificate_certificateNumber_key" ON "PublicCourseCertificate"("certificateNumber");

-- CreateIndex
CREATE INDEX "PublicCourseCertificate_userId_idx" ON "PublicCourseCertificate"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PublicCourseCertificate_userId_courseId_key" ON "PublicCourseCertificate"("userId", "courseId");

-- AddForeignKey
ALTER TABLE "PublicCourse" ADD CONSTRAINT "PublicCourse_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicCourseChapter" ADD CONSTRAINT "PublicCourseChapter_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "PublicCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicCourseLesson" ADD CONSTRAINT "PublicCourseLesson_chapterId_fkey" FOREIGN KEY ("chapterId") REFERENCES "PublicCourseChapter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicCourseEnrollment" ADD CONSTRAINT "PublicCourseEnrollment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicCourseEnrollment" ADD CONSTRAINT "PublicCourseEnrollment_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "PublicCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicCourseWishlist" ADD CONSTRAINT "PublicCourseWishlist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicCourseWishlist" ADD CONSTRAINT "PublicCourseWishlist_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "PublicCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicCourseProgress" ADD CONSTRAINT "PublicCourseProgress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "PublicCourseLesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicCourseCertificate" ADD CONSTRAINT "PublicCourseCertificate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicCourseCertificate" ADD CONSTRAINT "PublicCourseCertificate_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "PublicCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;
