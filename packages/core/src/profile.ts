import { z } from "zod";

export const learnerStyleSchema = z.object({
  detailLevel: z.enum(["concise", "detailed"]),
  examples: z.boolean(),
  tone: z.enum(["neutral", "friendly", "professional"]),
});

export const learnerProfileSchema = z.object({
  goal: z.string().trim().min(1).max(1500),
  workContext: z.string().trim().min(1).max(1500),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  language: z.enum(["es", "en"]),
  style: learnerStyleSchema,
  customRules: z.array(z.string().trim().min(1).max(500)).max(10),
  practiceCount: z.union([z.literal(5), z.literal(10), z.literal(20)]),
});

export type LearnerProfile = z.infer<typeof learnerProfileSchema>;

export interface LearnerProfileRecord extends LearnerProfile {
  id: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface LearnerProfileRepository {
  findByUserId(userId: string): Promise<LearnerProfileRecord | null>;
  upsertByUserId(userId: string, profile: LearnerProfile): Promise<LearnerProfileRecord>;
}

export type ProfileErrorCode = "PROFILE_NOT_FOUND" | "PROFILE_INVALID" | "PROFILE_STORAGE_ERROR";

export interface ProfileError {
  code: ProfileErrorCode;
  message: string;
}

export type ProfileResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: ProfileError };

export function createLearnerProfileService(repository: LearnerProfileRepository) {
  return {
    async getByUserId(userId: string): Promise<ProfileResult<LearnerProfileRecord>> {
      try {
        const profile = await repository.findByUserId(userId);
        if (!profile) {
          return {
            ok: false,
            error: { code: "PROFILE_NOT_FOUND", message: "Learner profile was not found." },
          };
        }
        return { ok: true, value: profile };
      } catch {
        return {
          ok: false,
          error: { code: "PROFILE_STORAGE_ERROR", message: "Learner profile could not be loaded." },
        };
      }
    },

    async saveByUserId(userId: string, input: unknown): Promise<ProfileResult<LearnerProfileRecord>> {
      const parsed = learnerProfileSchema.safeParse(input);
      if (!parsed.success) {
        return {
          ok: false,
          error: { code: "PROFILE_INVALID", message: "Learner profile data is invalid." },
        };
      }

      try {
        return { ok: true, value: await repository.upsertByUserId(userId, parsed.data) };
      } catch {
        return {
          ok: false,
          error: { code: "PROFILE_STORAGE_ERROR", message: "Learner profile could not be saved." },
        };
      }
    },
  };
}
