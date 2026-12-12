import {
  type AIGenerationRateLimitRepository,
  reserveAIGeneration,
} from "@rumbo/core";
import { db } from "@rumbo/db";

export function reserveUserAIGeneration(
  userId: string,
  maximumPerHour: number,
) {
  const repository: AIGenerationRateLimitRepository = {
    reserveWithinLimit: async (id, maximum, windowStart, now) =>
      db.$transaction(async (transaction) => {
        await transaction.$queryRaw<{ id: string }[]>`
          SELECT id FROM users WHERE id = ${id}::uuid FOR UPDATE
        `;

        await transaction.aIGenerationRequest.deleteMany({
          where: { userId: id, createdAt: { lt: windowStart } },
        });
        const requestCount = await transaction.aIGenerationRequest.count({
          where: {
            userId: id,
            createdAt: { gte: windowStart, lte: now },
          },
        });
        if (requestCount >= maximum) return false;

        await transaction.aIGenerationRequest.create({
          data: { userId: id, createdAt: now },
          select: { id: true },
        });
        return true;
      }),
  };

  return reserveAIGeneration(repository, userId, maximumPerHour);
}
