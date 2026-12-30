-- CreateTable
CREATE TABLE "TeacherModuleAccess" (
    "id" TEXT NOT NULL,
    "institutionId" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeacherModuleAccess_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TeacherModuleAccess_institutionId_idx" ON "TeacherModuleAccess"("institutionId");

-- CreateIndex
CREATE UNIQUE INDEX "TeacherModuleAccess_institutionId_module_key" ON "TeacherModuleAccess"("institutionId", "module");

-- AddForeignKey
ALTER TABLE "TeacherModuleAccess" ADD CONSTRAINT "TeacherModuleAccess_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE CASCADE ON UPDATE CASCADE;
