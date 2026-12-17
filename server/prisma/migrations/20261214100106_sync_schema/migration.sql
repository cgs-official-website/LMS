/*
  Warnings:

  - You are about to drop the column `createdAt` on the `Department` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Department` table. All the data in the column will be lost.
  - You are about to drop the column `contactEmail` on the `Institution` table. All the data in the column will be lost.
  - You are about to drop the column `isActive` on the `Institution` table. All the data in the column will be lost.
  - You are about to drop the column `phone` on the `Institution` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Institution` table. All the data in the column will be lost.
  - You are about to drop the column `classId` on the `Section` table. All the data in the column will be lost.
  - You are about to drop the column `classTeacherId` on the `Section` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `Section` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Section` table. All the data in the column will be lost.
  - You are about to drop the column `address` on the `StudentProfile` table. All the data in the column will be lost.
  - You are about to drop the column `admissionNumber` on the `StudentProfile` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `StudentProfile` table. All the data in the column will be lost.
  - You are about to drop the column `dateOfBirth` on the `StudentProfile` table. All the data in the column will be lost.
  - You are about to drop the column `gender` on the `StudentProfile` table. All the data in the column will be lost.
  - You are about to drop the column `guardianName` on the `StudentProfile` table. All the data in the column will be lost.
  - You are about to drop the column `guardianPhone` on the `StudentProfile` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `StudentProfile` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `Subject` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Subject` table. All the data in the column will be lost.
  - You are about to drop the column `createdAt` on the `TeacherProfile` table. All the data in the column will be lost.
  - You are about to drop the column `joinedOn` on the `TeacherProfile` table. All the data in the column will be lost.
  - You are about to drop the column `qualification` on the `TeacherProfile` table. All the data in the column will be lost.
  - You are about to drop the column `specialization` on the `TeacherProfile` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `TeacherProfile` table. All the data in the column will be lost.
  - You are about to drop the column `avatarUrl` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `institutionId` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `lastLoginAt` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `phone` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `User` table. All the data in the column will be lost.
  - You are about to drop the `AcademicYear` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Assignment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `AssignmentSubmission` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `AttendanceRecord` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Class` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Course` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Exam` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ExamResult` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Lesson` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Notification` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `StudentEnrollment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `TeacherAssignment` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[classLevelId,name]` on the table `Section` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[institutionId,rollNumber]` on the table `StudentProfile` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `classLevelId` to the `Section` table without a default value. This is not possible if the table is not empty.
  - Added the required column `rollNumber` to the `StudentProfile` table without a default value. This is not possible if the table is not empty.
  - Added the required column `name` to the `User` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "AcademicYear" DROP CONSTRAINT "AcademicYear_institutionId_fkey";

-- DropForeignKey
ALTER TABLE "Assignment" DROP CONSTRAINT "Assignment_courseId_fkey";

-- DropForeignKey
ALTER TABLE "AssignmentSubmission" DROP CONSTRAINT "AssignmentSubmission_assignmentId_fkey";

-- DropForeignKey
ALTER TABLE "AssignmentSubmission" DROP CONSTRAINT "AssignmentSubmission_studentId_fkey";

-- DropForeignKey
ALTER TABLE "AttendanceRecord" DROP CONSTRAINT "AttendanceRecord_courseId_fkey";

-- DropForeignKey
ALTER TABLE "AttendanceRecord" DROP CONSTRAINT "AttendanceRecord_markedById_fkey";

-- DropForeignKey
ALTER TABLE "AttendanceRecord" DROP CONSTRAINT "AttendanceRecord_studentId_fkey";

-- DropForeignKey
ALTER TABLE "Class" DROP CONSTRAINT "Class_academicYearId_fkey";

-- DropForeignKey
ALTER TABLE "Class" DROP CONSTRAINT "Class_institutionId_fkey";

-- DropForeignKey
ALTER TABLE "Course" DROP CONSTRAINT "Course_createdById_fkey";

-- DropForeignKey
ALTER TABLE "Course" DROP CONSTRAINT "Course_institutionId_fkey";

-- DropForeignKey
ALTER TABLE "Course" DROP CONSTRAINT "Course_sectionId_fkey";

-- DropForeignKey
ALTER TABLE "Course" DROP CONSTRAINT "Course_subjectId_fkey";

-- DropForeignKey
ALTER TABLE "Course" DROP CONSTRAINT "Course_teacherId_fkey";

-- DropForeignKey
ALTER TABLE "Exam" DROP CONSTRAINT "Exam_courseId_fkey";

-- DropForeignKey
ALTER TABLE "ExamResult" DROP CONSTRAINT "ExamResult_examId_fkey";

-- DropForeignKey
ALTER TABLE "ExamResult" DROP CONSTRAINT "ExamResult_studentId_fkey";

-- DropForeignKey
ALTER TABLE "Lesson" DROP CONSTRAINT "Lesson_courseId_fkey";

-- DropForeignKey
ALTER TABLE "Notification" DROP CONSTRAINT "Notification_userId_fkey";

-- DropForeignKey
ALTER TABLE "Section" DROP CONSTRAINT "Section_classId_fkey";

-- DropForeignKey
ALTER TABLE "Section" DROP CONSTRAINT "Section_classTeacherId_fkey";

-- DropForeignKey
ALTER TABLE "StudentEnrollment" DROP CONSTRAINT "StudentEnrollment_academicYearId_fkey";

-- DropForeignKey
ALTER TABLE "StudentEnrollment" DROP CONSTRAINT "StudentEnrollment_sectionId_fkey";

-- DropForeignKey
ALTER TABLE "StudentEnrollment" DROP CONSTRAINT "StudentEnrollment_studentId_fkey";

-- DropForeignKey
ALTER TABLE "TeacherAssignment" DROP CONSTRAINT "TeacherAssignment_sectionId_fkey";

-- DropForeignKey
ALTER TABLE "TeacherAssignment" DROP CONSTRAINT "TeacherAssignment_subjectId_fkey";

-- DropForeignKey
ALTER TABLE "TeacherAssignment" DROP CONSTRAINT "TeacherAssignment_teacherId_fkey";

-- DropForeignKey
ALTER TABLE "User" DROP CONSTRAINT "User_institutionId_fkey";

-- DropIndex
DROP INDEX "Section_classId_name_key";

-- DropIndex
DROP INDEX "StudentProfile_institutionId_admissionNumber_key";

-- DropIndex
DROP INDEX "StudentProfile_institutionId_idx";

-- DropIndex
DROP INDEX "TeacherProfile_institutionId_idx";

-- DropIndex
DROP INDEX "User_institutionId_idx";

-- DropIndex
DROP INDEX "User_role_idx";

-- AlterTable
ALTER TABLE "Department" DROP COLUMN "createdAt",
DROP COLUMN "updatedAt";

-- AlterTable
ALTER TABLE "Institution" DROP COLUMN "contactEmail",
DROP COLUMN "isActive",
DROP COLUMN "phone",
DROP COLUMN "updatedAt";

-- AlterTable
ALTER TABLE "Section" DROP COLUMN "classId",
DROP COLUMN "classTeacherId",
DROP COLUMN "createdAt",
DROP COLUMN "updatedAt",
ADD COLUMN     "classLevelId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "StudentProfile" DROP COLUMN "address",
DROP COLUMN "admissionNumber",
DROP COLUMN "createdAt",
DROP COLUMN "dateOfBirth",
DROP COLUMN "gender",
DROP COLUMN "guardianName",
DROP COLUMN "guardianPhone",
DROP COLUMN "updatedAt",
ADD COLUMN     "admissionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "rollNumber" TEXT NOT NULL,
ADD COLUMN     "sectionId" TEXT;

-- AlterTable
ALTER TABLE "Subject" DROP COLUMN "createdAt",
DROP COLUMN "updatedAt";

-- AlterTable
ALTER TABLE "TeacherProfile" DROP COLUMN "createdAt",
DROP COLUMN "joinedOn",
DROP COLUMN "qualification",
DROP COLUMN "specialization",
DROP COLUMN "updatedAt";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "avatarUrl",
DROP COLUMN "institutionId",
DROP COLUMN "lastLoginAt",
DROP COLUMN "phone",
DROP COLUMN "status",
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "name" TEXT NOT NULL;

-- DropTable
DROP TABLE "AcademicYear";

-- DropTable
DROP TABLE "Assignment";

-- DropTable
DROP TABLE "AssignmentSubmission";

-- DropTable
DROP TABLE "AttendanceRecord";

-- DropTable
DROP TABLE "Class";

-- DropTable
DROP TABLE "Course";

-- DropTable
DROP TABLE "Exam";

-- DropTable
DROP TABLE "ExamResult";

-- DropTable
DROP TABLE "Lesson";

-- DropTable
DROP TABLE "Notification";

-- DropTable
DROP TABLE "StudentEnrollment";

-- DropTable
DROP TABLE "TeacherAssignment";

-- DropEnum
DROP TYPE "AttendanceStatus";

-- DropEnum
DROP TYPE "CourseStatus";

-- DropEnum
DROP TYPE "NotificationType";

-- DropEnum
DROP TYPE "SubmissionStatus";

-- DropEnum
DROP TYPE "UserStatus";

-- CreateTable
CREATE TABLE "ClassLevel" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "institutionId" TEXT NOT NULL,

    CONSTRAINT "ClassLevel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeacherSubject" (
    "id" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "sectionId" TEXT NOT NULL,

    CONSTRAINT "TeacherSubject_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ClassLevel_institutionId_name_key" ON "ClassLevel"("institutionId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "TeacherSubject_teacherId_subjectId_sectionId_key" ON "TeacherSubject"("teacherId", "subjectId", "sectionId");

-- CreateIndex
CREATE UNIQUE INDEX "Section_classLevelId_name_key" ON "Section"("classLevelId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "StudentProfile_institutionId_rollNumber_key" ON "StudentProfile"("institutionId", "rollNumber");

-- AddForeignKey
ALTER TABLE "ClassLevel" ADD CONSTRAINT "ClassLevel_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Section" ADD CONSTRAINT "Section_classLevelId_fkey" FOREIGN KEY ("classLevelId") REFERENCES "ClassLevel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherProfile" ADD CONSTRAINT "TeacherProfile_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentProfile" ADD CONSTRAINT "StudentProfile_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentProfile" ADD CONSTRAINT "StudentProfile_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "Section"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherSubject" ADD CONSTRAINT "TeacherSubject_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "TeacherProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherSubject" ADD CONSTRAINT "TeacherSubject_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherSubject" ADD CONSTRAINT "TeacherSubject_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "Section"("id") ON DELETE CASCADE ON UPDATE CASCADE;
