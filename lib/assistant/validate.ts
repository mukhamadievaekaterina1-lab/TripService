export type QuestionValidation =
  | { ok: true; question: string }
  | { ok: false; error: string };

export function validateQuestion(value: unknown): QuestionValidation {
  const question = typeof value === "string" ? value.trim() : "";

  if (question.length < 3) {
    return { ok: false, error: "Вопрос слишком короткий." };
  }
  if (question.length > 500) {
    return { ok: false, error: "Вопрос длиннее 500 символов." };
  }

  return { ok: true, question };
}
