import { describe, expect, it, vi } from "vitest";
import { reserveAIGeneration } from "./ai-generation-rate-limit";

describe("reserveAIGeneration", () => {
  it("reserves within the configured rolling hour", async () => {
    const now = new Date("2026-01-02T03:04:05.000Z");
    const reserveWithinLimit = vi.fn().mockResolvedValue(true);

    const result = await reserveAIGeneration(
      { reserveWithinLimit },
      "user-id",
      30,
      now,
    );

    expect(reserveWithinLimit).toHaveBeenCalledWith(
      "user-id",
      30,
      new Date("2026-01-02T02:04:05.000Z"),
      now,
    );
    expect(result).toEqual({ ok: true, value: undefined });
  });

  it("returns an explicit error when the limit is reached", async () => {
    const result = await reserveAIGeneration(
      { reserveWithinLimit: vi.fn().mockResolvedValue(false) },
      "user-id",
      30,
      new Date(),
    );

    expect(result).toEqual({
      ok: false,
      error: { code: "limit-reached" },
    });
  });

  it("rejects an invalid configured limit without accessing persistence", async () => {
    const reserveWithinLimit = vi.fn();

    const result = await reserveAIGeneration(
      { reserveWithinLimit },
      "user-id",
      0,
    );

    expect(reserveWithinLimit).not.toHaveBeenCalled();
    expect(result).toEqual({
      ok: false,
      error: { code: "invalid-limit" },
    });
  });
});
