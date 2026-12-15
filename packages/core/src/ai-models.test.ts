import { describe, expect, it, vi } from "vitest";
import { createAiModelService, defaultAiModelPreferences, GEMINI_BASELINE_MODEL, mergeCatalog, type AiModelPreferences, type AiModelRecord } from "./ai-models";

function record(overrides: Partial<AiModelRecord> & { modelId: string }): AiModelRecord {
  return {
    displayName: overrides.modelId,
    status: "available",
    source: "user_key",
    supportsStructured: true,
    lastSeenAt: null,
    verifiedAt: null,
    deprecatedAt: null,
    lastErrorCode: null,
    ...overrides,
  };
}

function repository(initial: AiModelRecord[] = []) {
  let models = [...initial];
  let preferences: unknown = null;
  let lastSyncedAt: Date | null = null;
  return {
    list: vi.fn(async () => models),
    upsertMany: vi.fn(async (rows: Array<{ modelId: string; displayName: string; supportsStructured: boolean; source: AiModelRecord["source"]; seenAt: Date; verified: boolean }>) => {
      models = models.filter((model) => !rows.some((row) => row.modelId === model.modelId));
      models.push(...rows.map((row) => record({
        modelId: row.modelId,
        displayName: row.displayName,
        supportsStructured: row.supportsStructured,
        source: row.source,
        status: "available",
        lastSeenAt: row.seenAt,
        verifiedAt: row.verified ? row.seenAt : null,
      })));
    }),
    markDeprecatedMissing: vi.fn(async (activeIds: string[], at: Date) => {
      models = models.map((model) => activeIds.includes(model.modelId) ? model : { ...model, status: "deprecated", deprecatedAt: at });
    }),
    markStatus: vi.fn(async (modelId: string, status: AiModelRecord["status"], errorCode?: string | null) => {
      models = models.map((model) => model.modelId === modelId ? { ...model, status, lastErrorCode: errorCode ?? null } : model);
    }),
    getPreferences: vi.fn(async () => preferences),
    setPreferences: vi.fn(async (value: AiModelPreferences) => { preferences = value; }),
    getLastSyncedAt: vi.fn(async () => lastSyncedAt),
    setLastSyncedAt: vi.fn(async (at: Date) => { lastSyncedAt = at; }),
  };
}

describe("AI model catalog", () => {
  it("merges the shipped baseline with discovered models, preferring database rows", () => {
    const merged = mergeCatalog([
      record({ modelId: GEMINI_BASELINE_MODEL, status: "deprecated" }),
      record({ modelId: "gemini-3.8-pro" }),
    ]);

    expect(merged.find((model) => model.modelId === GEMINI_BASELINE_MODEL)?.status).toBe("deprecated");
    expect(merged.map((model) => model.modelId)).toContain("gemini-3.8-pro");
  });

  it("resolves candidates as default plus fallbacks, skipping unavailable models", async () => {
    const service = createAiModelService(repository([
      record({ modelId: "gemini-3.8-pro" }),
      record({ modelId: "gemini-3.8-flash-lite" }),
    ]));
    await service.savePreferences({ defaultModel: "gemini-3.8-pro", fallbacks: ["gemini-3.8-flash-lite", GEMINI_BASELINE_MODEL] }, "admin-1");
    await service.markUnreachable("gemini-3.8-flash-lite", "MODEL_NOT_FOUND");

    await expect(service.resolveCandidates()).resolves.toEqual(["gemini-3.8-pro", GEMINI_BASELINE_MODEL]);
  });

  it("falls back to an available model when the configured default is not available", async () => {
    const service = createAiModelService(repository([record({ modelId: "gemini-3.8-pro" })]));
    await service.savePreferences({ defaultModel: "gemini-3.8-pro", fallbacks: [] }, "admin-1");
    await service.markUnreachable("gemini-3.8-pro", "MODEL_NOT_FOUND");

    await expect(service.resolveCandidates()).resolves.toEqual([GEMINI_BASELINE_MODEL]);
  });

  it("rejects preferences that select an unavailable model", async () => {
    const service = createAiModelService(repository([record({ modelId: "gemini-3.8-pro", status: "deprecated" })]));

    const result = await service.savePreferences({ defaultModel: "gemini-3.8-pro", fallbacks: [] }, "admin-1");

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("INVALID_MODEL");
  });

  it("rejects duplicated models in preferences", async () => {
    const service = createAiModelService(repository());

    const result = await service.savePreferences({ defaultModel: GEMINI_BASELINE_MODEL, fallbacks: [GEMINI_BASELINE_MODEL] }, "admin-1");

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("INVALID_PREFERENCES");
  });

  it("only retires missing models when the sync is authoritative (admin key)", async () => {
    const userRepo = repository([record({ modelId: "gemini-3.8-pro" })]);
    const userService = createAiModelService(userRepo);
    await userService.recordModels([{ id: GEMINI_BASELINE_MODEL, displayName: "Flash", supportsStructured: true }], "user_key");
    expect(userRepo.markDeprecatedMissing).not.toHaveBeenCalled();

    const adminRepo = repository([record({ modelId: "gemini-3.8-pro" })]);
    const adminService = createAiModelService(adminRepo);
    await adminService.recordModels([{ id: GEMINI_BASELINE_MODEL, displayName: "Flash", supportsStructured: true }], "admin_key", { retireMissing: true });
    expect(adminRepo.markDeprecatedMissing).toHaveBeenCalledWith([GEMINI_BASELINE_MODEL], expect.any(Date));
  });

  it("returns the default preferences when nothing has been saved", async () => {
    const service = createAiModelService(repository());

    await expect(service.getPreferences()).resolves.toEqual(defaultAiModelPreferences);
  });
});
