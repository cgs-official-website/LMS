-- CreateEnum
CREATE TYPE "RevisionStatus" AS ENUM ('PENDING', 'COMPLETED');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'REVISION_REMINDER';

-- CreateTable
CREATE TABLE "RevisionTask" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "stage" INTEGER NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "status" "RevisionStatus" NOT NULL DEFAULT 'PENDING',
    "questions" JSONB,
    "generatedAt" TIMESTAMP(3),
    "notifiedAt" TIMESTAMP(3),
    "score" DOUBLE PRECISION,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RevisionTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevisionAttempt" (
    "id" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "answers" JSONB NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "totalQuestions" INTEGER NOT NULL,
    "correctCount" INTEGER NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RevisionAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RevisionTask_studentId_status_dueAt_idx" ON "RevisionTask"("studentId", "status", "dueAt");

-- CreateIndex
CREATE INDEX "RevisionTask_lessonId_idx" ON "RevisionTask"("lessonId");

-- CreateIndex
CREATE UNIQUE INDEX "RevisionTask_studentId_lessonId_stage_key" ON "RevisionTask"("studentId", "lessonId", "stage");

-- CreateIndex
CREATE INDEX "RevisionAttempt_taskId_idx" ON "RevisionAttempt"("taskId");

-- AddForeignKey
ALTER TABLE "RevisionTask" ADD CONSTRAINT "RevisionTask_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionTask" ADD CONSTRAINT "RevisionTask_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisionAttempt" ADD CONSTRAINT "RevisionAttempt_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "RevisionTask"("id") ON DELETE CASCADE ON UPDATE CASCADE;
