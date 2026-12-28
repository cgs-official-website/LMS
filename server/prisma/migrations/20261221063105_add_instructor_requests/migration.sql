-- CreateTable
CREATE TABLE "InstructorRequest" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "qualification" TEXT NOT NULL,
    "areaOfExpertise" TEXT NOT NULL,
    "teachingExperience" INTEGER NOT NULL DEFAULT 0,
    "currentOrganization" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "documentName" TEXT,
    "documentType" TEXT,
    "documentSize" INTEGER NOT NULL DEFAULT 0,
    "documentPath" TEXT,
    "status" "InstructorApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "reviewNote" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstructorRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InstructorRequest_email_key" ON "InstructorRequest"("email");

-- CreateIndex
CREATE INDEX "InstructorRequest_status_idx" ON "InstructorRequest"("status");

-- CreateIndex
CREATE INDEX "InstructorRequest_createdAt_idx" ON "InstructorRequest"("createdAt");
