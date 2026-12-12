import { z } from "zod";
import type { Result } from "./index";

export const exerciseAnswerSchema = z.object({
  answer: z.string().trim().min(1).max(4_000),
});

export type ExerciseEvaluationError =
  | { readonly code: "unsupported-written-answer" }
  | { readonly code: "invalid-question" };

export function evaluateObjectiveExercise(
  question: {
    readonly type: "multiple_choice" | "true_false" | "short_answer";
    readonly expectedAnswer: string;
    readonly concept: string;
    readonly explanation: string;
  },
  answer: string,
): Result<
  {
    readonly isCorrect: boolean;
    readonly concept: string;
    readonly feedback: string;
  },
  ExerciseEvaluationError
> {
  if (question.type === "short_answer") {
    return { ok: false, error: { code: "unsupported-written-answer" } };
  }
  const isCorrect =
    question.expectedAnswer.trim().toLocaleLowerCase() ===
    answer.trim().toLocaleLowerCase();
  return {
    ok: true,
    value: {
      isCorrect,
      concept: question.concept,
      feedback: isCorrect ? "Respuesta correcta." : question.explanation,
    },
  };
}
