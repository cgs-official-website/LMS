const QUESTION_TYPES = ["MCQ", "TRUE_FALSE", "DESCRIPTIVE"];

export function validateAssessment(data, isUpdate = false) {
  const errors = [];

  if (!isUpdate || data.title !== undefined) {
    if (!data.title || !String(data.title).trim()) {
      errors.push("Assessment title is required.");
    }
  }

  if (!isUpdate || data.durationMinutes !== undefined) {
    if (
      !Number.isInteger(Number(data.durationMinutes)) ||
      Number(data.durationMinutes) <= 0
    ) {
      errors.push("Duration must be a positive whole number.");
    }
  }

  if (data.description !== undefined && typeof data.description !== "string") {
    errors.push("Description must be text.");
  }

  if (data.dueDate !== undefined && data.dueDate !== null) {
    if (Number.isNaN(Date.parse(data.dueDate))) {
      errors.push("Invalid due date.");
    }
  }

  if (data.questions !== undefined) {
    if (!Array.isArray(data.questions) || data.questions.length === 0) {
      errors.push("At least one question is required.");
    } else {
      data.questions.forEach((question, index) => {
        const number = index + 1;

        if (!question.question || !String(question.question).trim()) {
          errors.push(`Question ${number}: Question text is required.`);
        }

        if (!QUESTION_TYPES.includes(question.type)) {
          errors.push(`Question ${number}: Invalid question type.`);
        }

        if (
          !Number.isFinite(Number(question.marks)) ||
          Number(question.marks) <= 0
        ) {
          errors.push(`Question ${number}: Marks must be positive.`);
        }

        if (question.type === "MCQ") {
          if (
            !Array.isArray(question.options) ||
            question.options.length < 2
          ) {
            errors.push(`Question ${number}: MCQ needs at least two options.`);
          }

          if (
            !question.correctAnswer ||
            !question.options?.includes(question.correctAnswer)
          ) {
            errors.push(
              `Question ${number}: Correct answer must match one of the options.`
            );
          }
        }

        if (
          question.type === "TRUE_FALSE" &&
          !["True", "False"].includes(question.correctAnswer)
        ) {
          errors.push(
            `Question ${number}: Correct answer must be True or False.`
          );
        }

        if (
          question.type === "DESCRIPTIVE" &&
          question.correctAnswer !== undefined &&
          question.correctAnswer !== null &&
          typeof question.correctAnswer !== "string"
        ) {
          errors.push(
            `Question ${number}: Descriptive answer must be text.`
          );
        }
      });
    }
  }

  return errors;
}