-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "actorEmail" TEXT,
ADD COLUMN     "actorName" TEXT,
ADD COLUMN     "actorRole" TEXT,
ADD COLUMN     "eventKey" TEXT,
ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "requestStatus" TEXT;

-- CreateIndex
CREATE INDEX "Notification_eventKey_idx" ON "Notification"("eventKey");
