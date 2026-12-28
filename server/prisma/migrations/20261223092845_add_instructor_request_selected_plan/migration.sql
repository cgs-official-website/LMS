-- AlterTable
ALTER TABLE "InstructorRequest" ADD COLUMN     "selectedPlanId" TEXT;

-- CreateIndex
CREATE INDEX "InstructorRequest_selectedPlanId_idx" ON "InstructorRequest"("selectedPlanId");

-- AddForeignKey
ALTER TABLE "InstructorRequest" ADD CONSTRAINT "InstructorRequest_selectedPlanId_fkey" FOREIGN KEY ("selectedPlanId") REFERENCES "SubscriptionPlan"("id") ON DELETE SET NULL ON UPDATE CASCADE;
