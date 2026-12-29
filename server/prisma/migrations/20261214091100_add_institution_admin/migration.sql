-- CreateTable
CREATE TABLE "InstitutionAdminProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "institutionId" TEXT NOT NULL,

    CONSTRAINT "InstitutionAdminProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InstitutionAdminProfile_userId_key" ON "InstitutionAdminProfile"("userId");

-- AddForeignKey
ALTER TABLE "InstitutionAdminProfile" ADD CONSTRAINT "InstitutionAdminProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstitutionAdminProfile" ADD CONSTRAINT "InstitutionAdminProfile_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE CASCADE ON UPDATE CASCADE;
