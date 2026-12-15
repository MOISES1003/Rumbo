import type { AiModelRecord, AiModelRepository, AiModelSource } from "@rumbo/core";
import { db } from "../client";

const PROVIDER = "google";
const PREFERENCES_KEY = "ai_model_preferences";
const SYNC_KEY = "ai_model_catalog_sync";

type AiModelRow = {
  modelId: string;
  displayName: string;
  status: string;
  source: string;
  supportsStructured: boolean;
  lastSeenAt: Date | null;
  verifiedAt: Date | null;
  deprecatedAt: Date | null;
  lastErrorCode: string | null;
};

function toRecord(row: AiModelRow): AiModelRecord | null {
  if (!["available", "deprecated", "unreachable"].includes(row.status)) return null;
  if (!["seed", "admin_key", "user_key", "runtime"].includes(row.source)) return null;
  return {
    modelId: row.modelId,
    displayName: row.displayName,
    status: row.status as AiModelRecord["status"],
    source: row.source as AiModelSource,
    supportsStructured: row.supportsStructured,
    lastSeenAt: row.lastSeenAt,
    verifiedAt: row.verifiedAt,
    deprecatedAt: row.deprecatedAt,
    lastErrorCode: row.lastErrorCode,
  };
}

/**
 * Prisma adapter (driven port) for the Gemini model catalog and preferences.
 * Preferences/sync changes write their audit log here (spec M13).
 */
export function createAiModelRepository(): AiModelRepository {
  return {
    async list() {
      const rows = await db.aiModel.findMany({ where: { provider: PROVIDER }, orderBy: { modelId: "asc" } });
      return rows.flatMap((row) => {
        const record = toRecord(row);
        return record ? [record] : [];
      });
    },

    async upsertMany(models) {
      for (const model of models) {
        const verifiedAt = model.verified ? model.seenAt : undefined;
        await db.aiModel.upsert({
          where: { provider_modelId: { provider: PROVIDER, modelId: model.modelId } },
          create: {
            provider: PROVIDER,
            modelId: model.modelId,
            displayName: model.displayName,
            status: "available",
            source: model.source,
            supportsStructured: model.supportsStructured,
            lastSeenAt: model.seenAt,
            verifiedAt,
          },
          update: {
            displayName: model.displayName,
            status: "available",
            source: model.source,
            supportsStructured: model.supportsStructured,
            lastSeenAt: model.seenAt,
            ...(verifiedAt ? { verifiedAt } : {}),
            deprecatedAt: null,
            lastErrorCode: null,
          },
        });
      }
    },

    async markDeprecatedMissing(activeModelIds, at) {
      await db.aiModel.updateMany({
        where: { provider: PROVIDER, modelId: { notIn: activeModelIds } },
        data: { status: "deprecated", deprecatedAt: at },
      });
    },

    async markStatus(modelId, status, errorCode) {
      await db.aiModel.upsert({
        where: { provider_modelId: { provider: PROVIDER, modelId } },
        create: { provider: PROVIDER, modelId, displayName: modelId, status, source: "runtime", lastErrorCode: errorCode ?? null },
        update: { status, lastErrorCode: errorCode ?? null },
      });
    },

    async getPreferences() {
      const setting = await db.appSetting.findUnique({ where: { key: PREFERENCES_KEY } });
      return setting?.value ?? null;
    },

    async setPreferences(preferences, adminId) {
      const previous = await db.appSetting.findUnique({ where: { key: PREFERENCES_KEY } });
      await db.appSetting.upsert({ where: { key: PREFERENCES_KEY }, create: { key: PREFERENCES_KEY, value: preferences }, update: { value: preferences } });
      await db.adminAuditLog.create({
        data: { adminId, action: "UPDATE_AI_MODEL_PREFERENCES", target: PROVIDER, oldValue: previous?.value ?? undefined, newValue: preferences },
      });
    },

    async getLastSyncedAt() {
      const setting = await db.appSetting.findUnique({ where: { key: SYNC_KEY } });
      const value = setting?.value as { syncedAt?: unknown } | null;
      if (typeof value?.syncedAt !== "string") return null;
      const parsed = new Date(value.syncedAt);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    },

    async setLastSyncedAt(at, adminId) {
      const value = { syncedAt: at.toISOString() };
      await db.appSetting.upsert({ where: { key: SYNC_KEY }, create: { key: SYNC_KEY, value }, update: { value } });
      await db.adminAuditLog.create({ data: { adminId, action: "SYNC_AI_MODELS", target: PROVIDER, newValue: value } });
    },
  };
}
