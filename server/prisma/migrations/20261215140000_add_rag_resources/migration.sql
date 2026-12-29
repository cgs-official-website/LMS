CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE "ResourceDocument" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "teacherId" TEXT NOT NULL,
  "teachingId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ResourceDocument_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ResourceDocument_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "TeacherProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ResourceDocument_teachingId_fkey" FOREIGN KEY ("teachingId") REFERENCES "TeacherSubject"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ResourceDocument_teacherId_teachingId_idx" ON "ResourceDocument"("teacherId", "teachingId");

CREATE TABLE "ResourceChunk" (
  "id" TEXT NOT NULL,
  "documentId" TEXT NOT NULL,
  "chunkIndex" INTEGER NOT NULL,
  "content" TEXT NOT NULL,
  "embedding" vector(768) NOT NULL,
  CONSTRAINT "ResourceChunk_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ResourceChunk_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "ResourceDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ResourceChunk_documentId_idx" ON "ResourceChunk"("documentId");
CREATE INDEX "ResourceChunk_embedding_idx" ON "ResourceChunk" USING hnsw ("embedding" vector_cosine_ops);
