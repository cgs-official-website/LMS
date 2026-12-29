import { GoogleGenAI } from "@google/genai";
import { prisma } from "../../config/database.js";
const GENERATION_MODEL =
  process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const EMBEDDING_MODEL =
  process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";

const DIMENSIONS = 768;

function aiClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw Object.assign(new Error("GEMINI_API_KEY is missing from server .env"), { status: 503 });
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

async function teacherProfile(userId) {
  const profile = await prisma.teacherProfile.findUnique({ where: { userId }, select: { id: true } });
  if (!profile) throw Object.assign(new Error("Teacher profile not found"), { status: 404 });
  return profile.id;
}

async function assertTeaching(teacherId, teachingId) {
  const record = await prisma.teacherSubject.findFirst({ where: { id: teachingId, teacherId }, select: { id: true } });
  if (!record) throw Object.assign(new Error("Class assignment not found"), { status: 404 });
}

function splitIntoChunks(text, maxChars = 1200, overlap = 180) {
  const clean = text.replace(/\s+/g, " ").trim();
  const chunks = [];
  let start = 0;
  while (start < clean.length) {
    let end = Math.min(start + maxChars, clean.length);
    if (end < clean.length) {
      const boundary = clean.lastIndexOf(". ", end);
      if (boundary > start + maxChars * 0.55) end = boundary + 1;
    }
    const chunk = clean.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    if (end >= clean.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return chunks;
}

async function embed(text) {
  const response = await aiClient().models.embedContent({
    model: EMBEDDING_MODEL,
    contents: text,
    config: { outputDimensionality: DIMENSIONS },
  });
  const values = response.embeddings?.[0]?.values;
  if (!values?.length) throw new Error("Gemini did not return an embedding");
  return values;
}

const vectorLiteral = (values) => `[${values.join(",")}]`;

export async function addResource(userId, { teachingId, title, text }) {
  const teacherId = await teacherProfile(userId);
  await assertTeaching(teacherId, teachingId);
  if (!title?.trim() || !text?.trim()) throw Object.assign(new Error("Title and resource text are required"), { status: 400 });
  if (text.length > 200000) throw Object.assign(new Error("Resource text must be under 200,000 characters"), { status: 413 });

  const chunks = splitIntoChunks(text);
  if (!chunks.length) throw Object.assign(new Error("No readable text found"), { status: 400 });

  const doc = await prisma.$queryRaw`
    INSERT INTO "ResourceDocument" ("id", "title", "teacherId", "teachingId", "createdAt")
    VALUES (gen_random_uuid()::text, ${title.trim()}, ${teacherId}, ${teachingId}, NOW())
    RETURNING "id", "title", "createdAt"
  `;
  const document = doc[0];
  try {
    for (let i = 0; i < chunks.length; i += 1) {
      const embedding = await embed(chunks[i]);
      await prisma.$executeRaw`
        INSERT INTO "ResourceChunk" ("id", "documentId", "chunkIndex", "content", "embedding")
        VALUES (gen_random_uuid()::text, ${document.id}, ${i}, ${chunks[i]}, ${vectorLiteral(embedding)}::vector)
      `;
    }
  } catch (error) {
    await prisma.$executeRaw`DELETE FROM "ResourceDocument" WHERE "id" = ${document.id}`;
    throw error;
  }
  return { id: document.id, title: document.title, chunks: chunks.length, createdAt: document.createdAt };
}

export async function listResources(userId) {
  const teacherId = await teacherProfile(userId);
  return prisma.$queryRaw`
    SELECT d."id", d."title", d."createdAt", ts."id" AS "teachingId",
           s."name" AS "subject", cl."name" AS "className", sec."name" AS "section",
           COUNT(rc."id")::int AS "chunkCount"
    FROM "ResourceDocument" d
    JOIN "TeacherSubject" ts ON ts."id" = d."teachingId"
    JOIN "Subject" s ON s."id" = ts."subjectId"
    JOIN "Section" sec ON sec."id" = ts."sectionId"
    JOIN "ClassLevel" cl ON cl."id" = sec."classLevelId"
    LEFT JOIN "ResourceChunk" rc ON rc."documentId" = d."id"
    WHERE d."teacherId" = ${teacherId}
    GROUP BY d."id", ts."id", s."name", cl."name", sec."name"
    ORDER BY d."createdAt" DESC
  `;
}

export async function generateContent(userId, { teachingId, topic, contentType, resourceText = "" }) {
  const teacherId = await teacherProfile(userId);
  await assertTeaching(teacherId, teachingId);
  if (!topic?.trim()) throw Object.assign(new Error("Enter a topic"), { status: 400 });
  const queryEmbedding = await embed(topic.trim());
  const matches = await prisma.$queryRaw`
    SELECT rc."content", d."title", 1 - (rc."embedding" <=> ${vectorLiteral(queryEmbedding)}::vector) AS similarity
    FROM "ResourceChunk" rc
    JOIN "ResourceDocument" d ON d."id" = rc."documentId"
    WHERE d."teacherId" = ${teacherId} AND d."teachingId" = ${teachingId}
    ORDER BY rc."embedding" <=> ${vectorLiteral(queryEmbedding)}::vector
    LIMIT 6
  `;
  const context = [
    ...matches.map((m) => `SOURCE: ${m.title}\n${m.content}`),
    resourceText.trim() ? `ADDITIONAL TEACHER MATERIAL:\n${resourceText.trim()}` : "",
  ].filter(Boolean).join("\n\n---\n\n");
  if (!context) throw Object.assign(new Error("Add a learning resource for this class before generating RAG-based content."), { status: 400 });

  const typeInstructions = {
    short_notes: "Create concise, student-friendly short notes with headings and bullets.",
    detailed_notes: "Create structured detailed notes with headings, definitions and examples.",
    explanation: "Explain the topic step by step in simple language, with an example.",
    key_points: "List the essential key points students should remember.",
    summary: "Write a clear summary of the supplied material.",
    faqs: "Create useful frequently asked questions with accurate answers.",
    questions: "Create a mix of multiple-choice, true/false and descriptive questions, followed by an answer key.",
    qa: "Answer the teacher's question (given as the topic) directly and clearly.",
  };
  const instruction = typeInstructions[contentType] || typeInstructions.detailed_notes;
  const response = await aiClient().models.generateContent({
    model: GENERATION_MODEL,
    contents: `You are an educational content assistant for a teacher. Use the supplied context as the primary source. Do not invent facts that are not supported by it. If information is missing, say so.\n\nTASK: ${instruction}\nTOPIC: ${topic}\n\nRETRIEVED LEARNING MATERIAL:\n${context}`,
    config: { temperature: 0.35, maxOutputTokens: 3000 },
  });
  return {
    content: response.text || "No content was generated. Please try again.",
    sources: matches.map((m) => ({ title: m.title, similarity: Number(m.similarity) })),
    model: GENERATION_MODEL,
  };
}

const FILE_TYPES = ["application/pdf", "text/plain", "image/png", "image/jpeg", "image/webp"];

// General-purpose assistant: not tied to a class or to saved resources
export async function chat({ message, history = [], file }) {
  const fail = (text, status = 400) => Object.assign(new Error(text), { status });
  if (!message?.trim()) throw fail("Enter a message");
  if (file && (!FILE_TYPES.includes(file.mimeType) || !file.data)) {
    throw fail("Only PDF, TXT, PNG, JPG and WEBP files are supported");
  }
  if (file && file.data.length > 14_000_000) throw fail("File must be 10 MB or smaller", 413);

  const parts = [{ text: message.trim() }];
  if (file) parts.push({ inlineData: { mimeType: file.mimeType, data: file.data } });

  const contents = [
    ...(Array.isArray(history) ? history.slice(-10) : []).map((h) => ({
      role: h.sender === "user" ? "user" : "model",
      parts: [{ text: String(h.text ?? "") }],
    })),
    { role: "user", parts },
  ];

  const response = await aiClient().models.generateContent({
    model: GENERATION_MODEL,
    contents,
    config: {
      systemInstruction: "You are EduAI, a helpful general-purpose assistant for a teacher. Answer clearly. If a file is attached, use it.",
      maxOutputTokens: 3000,
    },
  });
  return { content: response.text || "No answer was generated. Please try again." };
}
