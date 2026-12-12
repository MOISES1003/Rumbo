import { describe, expect, it } from "vitest";
import { evaluateObjectiveExercise } from "./evaluation";

const question = {
  type: "multiple_choice" as const,
  expectedAnswer: "B",
  concept: "concepto",
  explanation: "Revisa el concepto.",
};

describe("evaluateObjectiveExercise", () => {
  it("evaluates objective answers on the server", () => {
    expect(evaluateObjectiveExercise(question, "b")).toEqual({
      ok: true,
      value: {
        isCorrect: true,
        concept: "concepto",
        feedback: "Respuesta correcta.",
      },
    });
  });

  it("does not silently approve written answers", () => {
    expect(
      evaluateObjectiveExercise(
        { ...question, type: "short_answer" },
        "respuesta",
      ),
    ).toEqual({
      ok: false,
      error: { code: "unsupported-written-answer" },
    });
  });
});
