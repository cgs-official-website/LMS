-- AlterEnum
ALTER TYPE "PaymentType" ADD VALUE 'INSTRUCTOR_SUBSCRIPTION';

-- AlterTable
ALTER TABLE "Course" ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'English',
ADD COLUMN     "thumbnailUrl" TEXT;

-- AlterTable
ALTER TABLE "PaymentTransaction" ADD COLUMN     "instructorSubscriptionId" TEXT;

-- AlterTable
ALTER TABLE "SubscriptionPlan" ADD COLUMN     "planType" TEXT NOT NULL DEFAULT 'INSTITUTION';

-- CreateTable
CREATE TABLE "InstructorSubscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'PENDING',
    "startDate" TIMESTAMP(3),
    "expiryDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstructorSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InstructorSubscription_userId_idx" ON "InstructorSubscription"("userId");

-- CreateIndex
CREATE INDEX "InstructorSubscription_planId_idx" ON "InstructorSubscription"("planId");

-- CreateIndex
CREATE INDEX "InstructorSubscription_status_idx" ON "InstructorSubscription"("status");

-- AddForeignKey
ALTER TABLE "InstructorSubscription" ADD CONSTRAINT "InstructorSubscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstructorSubscription" ADD CONSTRAINT "InstructorSubscription_planId_fkey" FOREIGN KEY ("planId") REFERENCES "SubscriptionPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_instructorSubscriptionId_fkey" FOREIGN KEY ("instructorSubscriptionId") REFERENCES "InstructorSubscription"("id") ON DELETE SET NULL ON UPDATE CASCADE;
