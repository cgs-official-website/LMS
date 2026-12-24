-- AlterTable
ALTER TABLE "User" ADD COLUMN     "activationExpiresAt" TIMESTAMP(3),
ADD COLUMN     "activationTokenHash" TEXT;

-- CreateIndex
CREATE INDEX "User_activationTokenHash_idx" ON "User"("activationTokenHash");
