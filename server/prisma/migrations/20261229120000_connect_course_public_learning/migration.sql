-- Connect public learning courses to their original institution/public Course.

ALTER TABLE "PublicCourse"
ADD COLUMN "sourceCourseId" TEXT;

CREATE UNIQUE INDEX "PublicCourse_sourceCourseId_key"
ON "PublicCourse"("sourceCourseId");

ALTER TABLE "PublicCourse"
ADD CONSTRAINT "PublicCourse_sourceCourseId_fkey"
FOREIGN KEY ("sourceCourseId")
REFERENCES "Course"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;