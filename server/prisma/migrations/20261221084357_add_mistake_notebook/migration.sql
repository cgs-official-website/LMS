-- CreateEnum
CREATE TYPE "MistakeCategory" AS ENUM ('UNCATEGORIZED', 'DID_NOT_UNDERSTAND', 'FORGOT_CONCEPT', 'CARELESS_MISTAKE', 'RAN_OUT_OF_TIME');

-- CreateTable
CREATE TABLE "MistakeEntry" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourceRef" TEXT,
    "sourceQuestionId" TEXT,
    "subject" TEXT,
    "chapter" TEXT,
    "question" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "studentAnswer" TEXT NOT NULL,
    "correctAnswer" TEXT NOT NULL,
    "explanation" TEXT,
    "category" "MistakeCategory" NOT NULL DEFAULT 'UNCATEGORIZED',
    "practiceAttempts" INTEGER NOT NULL DEFAULT 0,
    "practiceCorrect" INTEGER NOT NULL DEFAULT 0,
    "masteryStreak" INTEGER NOT NULL DEFAULT 0,
    "isMastered" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MistakeEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MistakePracticeAttempt" (
    "id" TEXT NOT NULL,
    "mistakeId" TEXT NOT NULL,
    "studentAnswer" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "attemptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MistakePracticeAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MistakeEntry_studentId_category_idx" ON "MistakeEntry"("studentId", "category");

-- CreateIndex
CREATE INDEX "MistakeEntry_studentId_subject_idx" ON "MistakeEntry"("studentId", "subject");

-- CreateIndex
CREATE INDEX "MistakeEntry_studentId_isMastered_idx" ON "MistakeEntry"("studentId", "isMastered");

-- CreateIndex
CREATE INDEX "MistakeEntry_sourceType_sourceRef_idx" ON "MistakeEntry"("sourceType", "sourceRef");

-- CreateIndex
CREATE INDEX "MistakePracticeAttempt_mistakeId_attemptedAt_idx" ON "MistakePracticeAttempt"("mistakeId", "attemptedAt");

-- AddForeignKey
ALTER TABLE "MistakeEntry" ADD CONSTRAINT "MistakeEntry_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MistakePracticeAttempt" ADD CONSTRAINT "MistakePracticeAttempt_mistakeId_fkey" FOREIGN KEY ("mistakeId") REFERENCES "MistakeEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
