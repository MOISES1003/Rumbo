import type { Result } from "./index";

const ONE_HOUR_IN_MILLISECONDS = 60 * 60 * 1000;

export interface AIGenerationRateLimitRepository {
  reserveWithinLimit(
    userId: string,
    maximumPerHour: number,
    windowStart: Date,
    now: Date,
  ): Promise<boolean>;
}

export interface AIGenerationRateLimitError {
  readonly code: "invalid-limit" | "limit-reached";
}

export async function reserveAIGeneration(
  repository: AIGenerationRateLimitRepository,
  userId: string,
  maximumPerHour: number,
  now = new Date(),
): Promise<Result<void, AIGenerationRateLimitError>> {
  if (!Number.isSafeInteger(maximumPerHour) || maximumPerHour < 1) {
    return { ok: false, error: { code: "invalid-limit" } };
  }

  const reserved = await repository.reserveWithinLimit(
    userId,
    maximumPerHour,
    new Date(now.getTime() - ONE_HOUR_IN_MILLISECONDS),
    now,
  );
  if (!reserved) {
    return { ok: false, error: { code: "limit-reached" } };
  }

  return { ok: true, value: undefined };
}
