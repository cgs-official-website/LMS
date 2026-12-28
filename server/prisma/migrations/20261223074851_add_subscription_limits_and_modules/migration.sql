-- AlterTable
ALTER TABLE "InstitutionSubscription" ADD COLUMN     "billingDuration" "BillingDuration",
ADD COLUMN     "courseLimit" INTEGER,
ADD COLUMN     "customPrice" DOUBLE PRECISION,
ADD COLUMN     "institutionType" TEXT,
ADD COLUMN     "requestedCourses" TEXT,
ADD COLUMN     "requestedModules" TEXT,
ADD COLUMN     "selectedModules" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "storageLimitGb" INTEGER,
ADD COLUMN     "studentLimit" INTEGER,
ADD COLUMN     "teacherLimit" INTEGER;

-- AlterTable
ALTER TABLE "InstructorSubscription" ADD COLUMN     "billingDuration" "BillingDuration",
ADD COLUMN     "courseLimit" INTEGER,
ADD COLUMN     "customPrice" DOUBLE PRECISION,
ADD COLUMN     "storageLimitGb" INTEGER;

-- AlterTable
ALTER TABLE "SubscriptionPlan" ADD COLUMN     "courseLimit" INTEGER NOT NULL DEFAULT 25,
ADD COLUMN     "institutionType" TEXT,
ADD COLUMN     "pricingConfig" JSONB,
ADD COLUMN     "storageLimitGb" INTEGER NOT NULL DEFAULT 50;
