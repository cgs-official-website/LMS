-- Add module description and structured assessment questions safely without disturbing existing records
ALTER TABLE "CourseModule" ADD COLUMN IF NOT EXISTS "description" TEXT;
ALTER TABLE "CourseAssignment" ADD COLUMN IF NOT EXISTS "questions" JSONB NOT NULL DEFAULT '[]'::jsonb;
