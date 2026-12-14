import { describe, expect, it, vi } from "vitest";
import { createLearnerProfileService, learnerProfileSchema } from "./profile";

const validProfile = {
  goal: "Aprender fundamentos de análisis de datos.",
  workContext: "Trabajo en operaciones mineras.",
  level: "beginner" as const,
  language: "es" as const,
  style: { detailLevel: "detailed" as const, examples: true, tone: "friendly" as const },
  customRules: ["Usa ejemplos relacionados con minería."],
  practiceCount: 10 as const,
};

describe("learnerProfileSchema", () => {
  it("accepts a valid learning contract", () => {
    expect(learnerProfileSchema.safeParse(validProfile).success).toBe(true);
  });

  it("rejects more than ten personal rules", () => {
    expect(learnerProfileSchema.safeParse({ ...validProfile, customRules: Array(11).fill("regla") }).success).toBe(false);
  });
});

describe("createLearnerProfileService", () => {
  it("never reads or writes outside the provided user repository calls", async () => {
    const repository = {
      findByUserId: vi.fn().mockResolvedValue(null),
      upsertByUserId: vi.fn(),
    };
    const service = createLearnerProfileService(repository);

    const result = await service.getByUserId("user-1");

    expect(result.ok).toBe(false);
    expect(repository.findByUserId).toHaveBeenCalledWith("user-1");
    expect(repository.findByUserId).toHaveBeenCalledTimes(1);
  });
});
