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

export async function indexResourceText({ documentId, text }) {
  if (!documentId || !text?.trim()) {
    return;
  }

  if (text.length > 200000) {
    text = text.slice(0, 200000);
  }

  const chunks = splitIntoChunks(text);

  for (let i = 0; i < chunks.length; i += 1) {
    const embedding = await embed(chunks[i]);

    await prisma.$executeRaw`
      INSERT INTO "ResourceChunk"
        ("id", "documentId", "chunkIndex", "content", "embedding")
      VALUES
        (
          gen_random_uuid()::text,
          ${documentId},
          ${i},
          ${chunks[i]},
          ${vectorLiteral(embedding)}::vector
        )
    `;
  }

  return chunks.length;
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
// STUDENT AI LEARNING ASSISTANT
// Retrieves only learning resources assigned to the student's section.

export async function studentChat(userId, { message, history = [] }) {
  const fail = (text, status = 400) =>
    Object.assign(new Error(text), { status });

  if (!message?.trim()) {
    throw fail("Please enter your question.");
  }

  if (message.length > 3000) {
    throw fail("Your message must be under 3,000 characters.", 413);
  }

  // Find the authenticated student's profile.
  const student = await prisma.studentProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      sectionId: true,
    },
  });

  if (!student) {
    throw fail("Student profile not found.", 404);
  }

  if (!student.sectionId) {
    throw fail("Your account is not assigned to a class section yet.", 403);
  }

  // Convert the student's question into an embedding.
  const queryEmbedding = await embed(message.trim());
  const queryVector = vectorLiteral(queryEmbedding);

  // Retrieve only indexed resources belonging to this student's section.
  const matches = await prisma.$queryRaw`
    SELECT
      rc."content",
      d."title",
      s."name" AS "subject",
      1 - (
        rc."embedding" <=> ${queryVector}::vector
      ) AS "similarity"

    FROM "ResourceChunk" rc

    INNER JOIN "ResourceDocument" d
      ON d."id" = rc."documentId"

    INNER JOIN "TeacherSubject" ts
      ON ts."id" = d."teachingId"

    INNER JOIN "Subject" s
      ON s."id" = ts."subjectId"

    WHERE
      ts."sectionId" = ${student.sectionId}
      AND d."filePath" IS NOT NULL

    ORDER BY
      rc."embedding" <=> ${queryVector}::vector

    LIMIT 6
  `;

  // Prepare retrieved learning material.
  const context = matches
    .map((item, index) => `
SOURCE ${index + 1}
Title: ${item.title}
Subject: ${item.subject}

${item.content}
`)
    .join("\n\n");

  const hasContext = matches.length > 0;

  const studentPrompt = hasContext
    ? `
STUDENT QUESTION:
${message.trim()}

RETRIEVED CLASS LEARNING MATERIAL:

${context}

INSTRUCTIONS:
1. Answer the student's question in simple, student-friendly language.
2. Use the retrieved class materials as your primary reference.
3. Explain difficult concepts step by step.
4. Give examples when useful.
5. Do not invent information or pretend something is present in the uploaded materials when it is not.
6. If the retrieved materials do not contain enough information, clearly mention that.
7. Keep the answer organized with headings or bullet points when appropriate.
`
    : `
STUDENT QUESTION:
${message.trim()}

No relevant indexed learning material was found in the student's assigned class resources.

INSTRUCTIONS:
1. You may explain the concept using your general educational knowledge.
2. Clearly tell the student that the answer is not based on their uploaded class resources.
3. Do not claim that you found information in a document.
4. Explain the concept simply and step by step.
`;

  // Keep a limited amount of conversation history.
  const safeHistory = Array.isArray(history)
    ? history.slice(-8).map((item) => ({
        role: item.sender === "user" ? "user" : "model",
        parts: [
          {
            text: String(item.text ?? "").slice(0, 4000),
          },
        ],
      }))
    : [];

  const response = await aiClient().models.generateContent({
    model: GENERATION_MODEL,

    contents: [
      ...safeHistory,
      {
        role: "user",
        parts: [{ text: studentPrompt }],
      },
    ],

    config: {
      systemInstruction: `
You are EduAI, a friendly Student Learning Assistant in Unified LMS.

Your responsibilities:
- Explain academic concepts.
- Help students understand their lessons.
- Summarize learning materials.
- Support exam preparation.
- Generate practice questions.
- Help students understand difficult topics.

Always use clear, encouraging and age-appropriate language.

Never claim to have accessed a document unless its content is supplied in the retrieved context.
Do not reveal internal database information, embeddings, vector indexes or technical implementation details.
`,
      temperature: 0.4,
      maxOutputTokens: 2500,
    },
  });

  // Return document titles, not internal chunk or embedding information.
  const uniqueSources = [
    ...new Map(
      matches.map((item) => [
        item.title,
        {
          title: item.title,
          subject: item.subject,
        },
      ])
    ).values(),
  ];

  return {
    content:
      response.text ||
      "I couldn't generate an answer. Please try again.",

    sources: uniqueSources,

    grounded: hasContext,
  };
}