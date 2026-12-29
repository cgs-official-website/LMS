-- CreateTable
CREATE TABLE "RemedialTask" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "teachingId" TEXT NOT NULL,
    "task" TEXT NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RemedialTask_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "RemedialTask" ADD CONSTRAINT "RemedialTask_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RemedialTask" ADD CONSTRAINT "RemedialTask_teachingId_fkey" FOREIGN KEY ("teachingId") REFERENCES "TeacherSubject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
