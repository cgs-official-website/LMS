-- CreateTable
CREATE TABLE "InstitutionSettings" (
    "id" TEXT NOT NULL,
    "institutionId" TEXT NOT NULL,
    "websiteUrl" TEXT,
    "description" TEXT,
    "academicYear" TEXT NOT NULL DEFAULT '2026-2027',
    "academicTerm" TEXT NOT NULL DEFAULT 'Semester 1',
    "gradingSystem" TEXT NOT NULL DEFAULT 'PERCENTAGE',
    "attendanceThreshold" INTEGER NOT NULL DEFAULT 75,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    "dateFormat" TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
    "studentActivityNotifications" BOOLEAN NOT NULL DEFAULT true,
    "teacherActivityNotifications" BOOLEAN NOT NULL DEFAULT true,
    "attendanceAlerts" BOOLEAN NOT NULL DEFAULT true,
    "assessmentReminders" BOOLEAN NOT NULL DEFAULT true,
    "supportTicketUpdates" BOOLEAN NOT NULL DEFAULT true,
    "systemAnnouncements" BOOLEAN NOT NULL DEFAULT true,
    "emailNotifications" BOOLEAN NOT NULL DEFAULT true,
    "primaryColor" TEXT NOT NULL DEFAULT '#1D356D',
    "secondaryColor" TEXT NOT NULL DEFAULT '#86396E',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstitutionSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InstitutionSettings_institutionId_key" ON "InstitutionSettings"("institutionId");

-- AddForeignKey
ALTER TABLE "InstitutionSettings" ADD CONSTRAINT "InstitutionSettings_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE CASCADE ON UPDATE CASCADE;
