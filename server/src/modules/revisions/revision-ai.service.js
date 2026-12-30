const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";

export async function generateRevisionQuestions(lesson) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw Object.assign(
      new Error("AI revision generation is not configured. Add OPENAI_API_KEY to the server environment."),
      { status: 503 }
    );
  }

  const content = String(lesson.content || "").slice(0, 12000);

  if (content.trim().length < 80) {
    throw Object.assign(
      new Error("This lesson does not contain enough content to generate a revision quiz."),
      { status: 422 }
    );
  }

  const response = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `
You are an educational quiz generator.

Create exactly 5 multiple-choice revision questions
using ONLY the supplied lesson content.

Rules:
- Questions must test understanding, not just memorization.
- Each question must have exactly 4 options.
- Only one option must be correct.
- Keep the language suitable for students.
- Do not use information outside the lesson.
- Return valid JSON only.

Required format:
{
  "questions": [
    {
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Short explanation"
    }
  ]
}
          `,
        },
        {
          role: "user",
          content: `
Lesson title: ${lesson.title}

Chapter: ${lesson.chapter || "General"}

Lesson content:
${content}
          `,
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();

    console.error("AI revision generation error:", errorText);

    throw Object.assign(
      new Error("Unable to generate revision questions. Please try again later."),
      { status: 502 }
    );
  }

  const data = await response.json();

  const rawContent = data.choices?.[0]?.message?.content;

  if (!rawContent) {
    throw Object.assign(
      new Error("AI returned an empty revision quiz."),
      { status: 502 }
    );
  }

  let parsed;

  try {
    parsed = JSON.parse(rawContent);
  } catch {
    throw Object.assign(
      new Error("Unable to read the generated revision questions."),
      { status: 502 }
    );
  }

  const questions = parsed.questions;

  if (!Array.isArray(questions) || questions.length !== 5) {
    throw Object.assign(
      new Error("AI did not generate the required five questions."),
      { status: 502 }
    );
  }

  return questions.map((question) => {
    const correctIndex = Number(question.correctIndex);

    if (
      !question.question ||
      !Array.isArray(question.options) ||
      question.options.length !== 4 ||
      !Number.isInteger(correctIndex) ||
      correctIndex < 0 ||
      correctIndex > 3
    ) {
      throw Object.assign(
        new Error("AI generated an invalid revision question."),
        { status: 502 }
      );
    }

    return {
      question: String(question.question),
      options: question.options.map(String),
      correctIndex,
      explanation: String(question.explanation || ""),
    };
  });
}