CREATE TABLE IF NOT EXISTS "CourseApprovalRecord" (
  "id" TEXT PRIMARY KEY,
  "courseId" TEXT NOT NULL,
  "courseTitle" TEXT NOT NULL,
  "instructorName" TEXT NOT NULL,
  "instructorEmail" TEXT NOT NULL,
  "reviewerName" TEXT NOT NULL,
  "decision" "CourseApprovalStatus" NOT NULL,
  "feedback" TEXT,
  "submittedAt" TIMESTAMP(3),
  "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);