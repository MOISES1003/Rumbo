import { describe, expect, it } from "vitest";
import type { LearnerProfile } from "./learner-profile";
import { buildLearningContext } from "./learning-context";

const profile: LearnerProfile = {
  goal: "Aprender arquitectura de software",
  workContext: "",
  level: "beginner",
  language: "es",
  style: { detail: "detailed", manyExamples: true, tone: "" },
  customRules: [],
  practiceExerciseCount: 10,
};

describe("buildLearningContext", () => {
  it("orders profile, module, and topic context", () => {
    const context = buildLearningContext({
      profile,
      moduleContext: "Fundamentos de diseño",
      topicInstructions: "Explica Clean Architecture",
    });

    expect(context.map((segment) => segment.source)).toEqual([
      "profile",
      "module",
      "topic",
    ]);
    expect(context[0]).toEqual({ source: "profile", value: profile });
  });

  it("omits blank optional contexts while keeping the profile", () => {
    expect(
      buildLearningContext({
        profile,
        moduleContext: " ",
        topicInstructions: "",
      }),
    ).toEqual([{ source: "profile", value: profile }]);
  });
});
