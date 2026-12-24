-- AlterTable
ALTER TABLE "SupportTicket" ADD COLUMN     "escalationNote" TEXT,
ADD COLUMN     "forwardedAt" TIMESTAMP(3),
ADD COLUMN     "forwardedToSuperAdmin" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "institutionId" TEXT;

-- CreateIndex
CREATE INDEX "SupportTicket_institutionId_status_createdAt_idx" ON "SupportTicket"("institutionId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "SupportTicket_forwardedToSuperAdmin_createdAt_idx" ON "SupportTicket"("forwardedToSuperAdmin", "createdAt");

-- AddForeignKey
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE CASCADE ON UPDATE CASCADE;
