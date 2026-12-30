-- CreateTable
CREATE TABLE "TeacherSettings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "classReminders" BOOLEAN NOT NULL DEFAULT true,
    "assessmentReminders" BOOLEAN NOT NULL DEFAULT true,
    "studentAlerts" BOOLEAN NOT NULL DEFAULT true,
    "systemUpdates" BOOLEAN NOT NULL DEFAULT true,
    "theme" TEXT NOT NULL DEFAULT 'LIGHT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeacherSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TeacherSettings_userId_key" ON "TeacherSettings"("userId");

-- AddForeignKey
ALTER TABLE "TeacherSettings" ADD CONSTRAINT "TeacherSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
