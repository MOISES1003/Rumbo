import { z } from "zod";

export const learnerProfileSchema = z.object({
  goal: z.string().trim().min(1).max(1500),
  workContext: z.string().trim().max(500),
  level: z.string().trim().min(1).max(80),
  language: z.string().trim().min(2).max(35),
  style: z.object({
    detail: z.enum(["concise", "detailed"]),
    manyExamples: z.boolean(),
    tone: z.string().trim().max(120),
  }),
  customRules: z.array(z.string().trim().min(1)).max(10),
  practiceExerciseCount: z.union([z.literal(5), z.literal(10), z.literal(20)]),
});

export type LearnerProfile = z.infer<typeof learnerProfileSchema>;
