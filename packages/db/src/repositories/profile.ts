import { learnerProfileSchema, type LearnerProfileRepository } from "@rumbo/core";
import { db } from "../client";

/** Prisma adapter for the learner profile port (spec M2). */
export function createLearnerProfileRepository(): LearnerProfileRepository {
  return {
    async findByUserId(userId) {
      const row = await db.learnerProfile.findUnique({ where: { userId } });
      if (!row) return null;
      const parsed = learnerProfileSchema.safeParse({
        goal: row.goal,
        workContext: row.workContext,
        level: row.level,
        language: row.language,
        style: row.style,
        customRules: row.customRules,
        practiceCount: row.practiceCount,
      });
      if (!parsed.success) return null;
      return { ...parsed.data, id: row.id, userId: row.userId, createdAt: row.createdAt, updatedAt: row.updatedAt };
    },
    async upsertByUserId(userId, profile) {
      const row = await db.learnerProfile.upsert({
        where: { userId },
        create: { userId, ...profile },
        update: profile,
      });
      return { ...profile, id: row.id, userId: row.userId, createdAt: row.createdAt, updatedAt: row.updatedAt };
    },
  };
}
