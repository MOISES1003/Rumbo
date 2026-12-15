import { z } from "zod";
import type { AppError, Result } from "./result";

export const aiModelStatusSchema = z.enum(["available", "deprecated", "unreachable"]);
export type AiModelStatus = z.infer<typeof aiModelStatusSchema>;
export const aiModelSourceSchema = z.enum(["seed", "admin_key", "user_key", "runtime"]);
export type AiModelSource = z.infer<typeof aiModelSourceSchema>;

export const GEMINI_BASELINE_MODEL = "gemini-3.8-flash";

export interface AiModelRecord {
  modelId: string;
  displayName: string;
  status: AiModelStatus;
  source: AiModelSource;
  supportsStructured: boolean;
  lastSeenAt: Date | null;
  verifiedAt: Date | null;
  deprecatedAt: Date | null;
  lastErrorCode: string | null;
}

/**
 * Shipped baseline so the admin can pick a model before any key is available.
 * It is a hint, not a verification: rows discovered with a real key override it.
 */
export const geminiBaselineModels: AiModelRecord[] = [
  {
    modelId: GEMINI_BASELINE_MODEL,
    displayName: "Gemini 3.8 Flash",
    status: "available",
    source: "seed",
    supportsStructured: true,
    lastSeenAt: null,
    verifiedAt: null,
    deprecatedAt: null,
    lastErrorCode: null,
  },
];

export const aiModelPreferencesSchema = z.object({
  defaultModel: z.string().trim().min(1).max(160),
  fallbacks: z.array(z.string().trim().min(1).max(160)).max(2),
});
export type AiModelPreferences = z.infer<typeof aiModelPreferencesSchema>;

export const defaultAiModelPreferences: AiModelPreferences = {
  defaultModel: GEMINI_BASELINE_MODEL,
  fallbacks: [],
};

export interface AiModelRepository {
  list(): Promise<AiModelRecord[]>;
  upsertMany(models: Array<{ modelId: string; displayName: string; supportsStructured: boolean; source: AiModelSource; seenAt: Date; verified: boolean }>): Promise<void>;
  markDeprecatedMissing(activeModelIds: string[], at: Date): Promise<void>;
  markStatus(modelId: string, status: AiModelStatus, errorCode?: string | null): Promise<void>;
  getPreferences(): Promise<unknown | null>;
  setPreferences(preferences: AiModelPreferences, adminId: string): Promise<void>;
  getLastSyncedAt(): Promise<Date | null>;
  setLastSyncedAt(at: Date, adminId: string): Promise<void>;
}

export type AiModelErrorCode = "INVALID_PREFERENCES" | "INVALID_MODEL";

export type AiModelError = AppError<AiModelErrorCode>;

export type AiModelResult<T> = Result<T, AiModelErrorCode>;

export function mergeCatalog(records: AiModelRecord[]): AiModelRecord[] {
  const catalog = new Map(geminiBaselineModels.map((model) => [model.modelId, model]));
  for (const record of records) catalog.set(record.modelId, record);
  return [...catalog.values()].sort((left, right) => left.modelId.localeCompare(right.modelId));
}

export function createAiModelService(repository: AiModelRepository) {
  async function getCatalog(): Promise<AiModelRecord[]> {
    return mergeCatalog(await repository.list());
  }

  async function getPreferences(): Promise<AiModelPreferences> {
    const parsed = aiModelPreferencesSchema.safeParse(await repository.getPreferences());
    return parsed.success ? parsed.data : defaultAiModelPreferences;
  }

  function availableModelIds(catalog: AiModelRecord[]): Set<string> {
    return new Set(catalog.filter((model) => model.status === "available" && model.supportsStructured).map((model) => model.modelId));
  }

  return {
    getCatalog,
    getPreferences,

    /** Ordered candidates for the gateway: default first, then fallbacks, never unavailable models. */
    async resolveCandidates(): Promise<string[]> {
      const [catalog, preferences] = await Promise.all([getCatalog(), getPreferences()]);
      const available = availableModelIds(catalog);
      const ordered = [preferences.defaultModel, ...preferences.fallbacks].filter((modelId) => available.has(modelId));
      if (ordered.length > 0) return [...new Set(ordered)];
      return catalog.filter((model) => available.has(model.modelId)).map((model) => model.modelId).slice(0, 1);
    },

    async savePreferences(input: unknown, adminId: string): Promise<AiModelResult<AiModelPreferences>> {
      const parsed = aiModelPreferencesSchema.safeParse(input);
      if (!parsed.success) return { ok: false, error: { code: "INVALID_PREFERENCES", message: "La configuración de modelos no es válida." } };

      const catalog = await getCatalog();
      const available = availableModelIds(catalog);
      const selected = [parsed.data.defaultModel, ...parsed.data.fallbacks];
      if (selected.some((modelId) => !available.has(modelId))) {
        return { ok: false, error: { code: "INVALID_MODEL", message: "Uno de los modelos seleccionados no está disponible." } };
      }
      if (new Set(selected).size !== selected.length) {
        return { ok: false, error: { code: "INVALID_PREFERENCES", message: "No puedes repetir el mismo modelo." } };
      }

      await repository.setPreferences(parsed.data, adminId);
      return { ok: true, value: parsed.data };
    },

    /** Records models discovered with a real key: they become available and verified. */
    async recordModels(models: Array<{ id: string; displayName: string; supportsStructured: boolean }>, source: AiModelSource, options?: { retireMissing?: boolean }): Promise<void> {
      const seenAt = new Date();
      await repository.upsertMany(models.map((model) => ({ modelId: model.id, displayName: model.displayName, supportsStructured: model.supportsStructured, source, seenAt, verified: source === "admin_key" || source === "user_key" })));
      // Only an authoritative sync (admin key) may retire models. A user key can
      // legitimately see fewer models (different project/permissions).
      if (options?.retireMissing) await repository.markDeprecatedMissing(models.map((model) => model.id), seenAt);
    },

    async markUnreachable(modelId: string, errorCode: string | null): Promise<void> {
      await repository.markStatus(modelId, "unreachable", errorCode);
    },

    async setStatus(modelId: string, status: AiModelStatus): Promise<void> {
      await repository.markStatus(modelId, status, status === "available" ? null : undefined);
    },

    getLastSyncedAt(): Promise<Date | null> {
      return repository.getLastSyncedAt();
    },

    async markSynced(at: Date, adminId: string): Promise<void> {
      await repository.setLastSyncedAt(at, adminId);
    },
  };
}
