import { describe, expect, it } from "vitest";
import { learnerProfileSchema } from "./learner-profile";

const validProfile = {
  goal: "Aprender arquitectura de software",
  workContext: "",
  level: "Principiante",
  language: "es",
  style: {
    detail: "detailed",
    manyExamples: true,
    tone: "Cercano",
  },
  customRules: ["Usa ejemplos prácticos"],
  practiceExerciseCount: 10,
};

describe("learnerProfileSchema", () => {
  it("accepts a profile with a supported practice count", () => {
    expect(learnerProfileSchema.safeParse(validProfile).success).toBe(true);
  });

  it("allows goals up to 1,500 characters and rejects longer goals", () => {
    expect(
      learnerProfileSchema.safeParse({
        ...validProfile,
        goal: "x".repeat(1500),
      }).success,
    ).toBe(true);
    expect(
      learnerProfileSchema.safeParse({
        ...validProfile,
        goal: "x".repeat(1501),
      }).success,
    ).toBe(false);
  });

  it("rejects more than ten personal rules or unsupported counts", () => {
    expect(
      learnerProfileSchema.safeParse({
        ...validProfile,
        customRules: Array.from({ length: 11 }, (_, index) => `Regla ${index}`),
      }).success,
    ).toBe(false);
    expect(
      learnerProfileSchema.safeParse({
        ...validProfile,
        practiceExerciseCount: 15,
      }).success,
    ).toBe(false);
  });
});
