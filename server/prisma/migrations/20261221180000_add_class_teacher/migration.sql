ALTER TABLE "Section" ADD COLUMN IF NOT EXISTS "classTeacherId" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Section_classTeacherId_fkey'
  ) THEN
    ALTER TABLE "Section" ADD CONSTRAINT "Section_classTeacherId_fkey"
      FOREIGN KEY ("classTeacherId") REFERENCES "TeacherProfile"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;