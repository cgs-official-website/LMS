-- DropForeignKey
ALTER TABLE "CourseLesson" DROP CONSTRAINT "CourseLesson_chapterId_fkey";

-- DropForeignKey
ALTER TABLE "CourseMaterial" DROP CONSTRAINT "CourseMaterial_lessonId_fkey";

-- DropIndex
DROP INDEX "CourseLesson_chapterId_idx";

-- DropIndex
DROP INDEX "CourseMaterial_lessonId_idx";

-- DropIndex
DROP INDEX "CourseMaterial_moduleId_idx";

-- AlterTable
ALTER TABLE "CourseLesson" DROP COLUMN "chapterId",
DROP COLUMN "description",
DROP COLUMN "position",
ALTER COLUMN "moduleId" SET NOT NULL;

-- AlterTable
ALTER TABLE "CourseMaterial" DROP COLUMN "lessonId",
DROP COLUMN "title",
ALTER COLUMN "fileType" SET NOT NULL,
ALTER COLUMN "courseId" SET NOT NULL,
ALTER COLUMN "name" SET NOT NULL;

-- AlterTable
ALTER TABLE "Institution" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "PublicCourse" ADD COLUMN     "sourceCourseId" TEXT;

-- AlterTable
ALTER TABLE "TeacherCourse" DROP COLUMN "status",
ADD COLUMN     "status" "CourseStatus" NOT NULL DEFAULT 'DRAFT';

-- AlterTable
ALTER TABLE "TeacherProfile" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- DropTable
DROP TABLE "lms_store";

-- DropEnum
DROP TYPE "TeacherCourseStatus";

-- CreateTable
CREATE TABLE "TeacherCourseLesson" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "content" TEXT,
    "videoUrl" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "chapterId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeacherCourseLesson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeacherCourseMaterial" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileType" TEXT,
    "lessonId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TeacherCourseMaterial_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TeacherCourseLesson_chapterId_idx" ON "TeacherCourseLesson"("chapterId");

-- CreateIndex
CREATE INDEX "TeacherCourseMaterial_lessonId_idx" ON "TeacherCourseMaterial"("lessonId");

-- CreateIndex
CREATE UNIQUE INDEX "PublicCourse_sourceCourseId_key" ON "PublicCourse"("sourceCourseId");

-- CreateIndex
CREATE INDEX "TeacherCourse_status_idx" ON "TeacherCourse"("status");

-- AddForeignKey
ALTER TABLE "TeacherCourseLesson" ADD CONSTRAINT "TeacherCourseLesson_chapterId_fkey" FOREIGN KEY ("chapterId") REFERENCES "CourseChapter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherCourseMaterial" ADD CONSTRAINT "TeacherCourseMaterial_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "TeacherCourseLesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PublicCourse" ADD CONSTRAINT "PublicCourse_sourceCourseId_fkey" FOREIGN KEY ("sourceCourseId") REFERENCES "Course"("id") ON DELETE SET NULL ON UPDATE CASCADE;
