import { createAiModelService, decryptSecret, type AiModelSource } from "@rumbo/core";
import { createAiLogger, createGeminiProvider, listGeminiModels, type DiscoveredModel } from "@rumbo/ai";
import { createAiModelRepository, db } from "@rumbo/db";

/**
 * Server orchestration for the Gemini catalog (M13): candidate caching,
 * provider wiring and admin-key sync. Persistence lives in the @rumbo/db
 * adapter (`createAiModelRepository`); domain rules live in @rumbo/core.
 */
const PROVIDER = "google";
const CACHE_TTL_MS = 60_000;

const service = createAiModelService(createAiModelRepository());
const log = createAiLogger("models");

let candidatesCache: { models: string[]; expiresAt: number } | null = null;

export function clearAiModelCache(): void {
  candidatesCache = null;
}

export function getAiModelService() {
  return service;
}

export async function getGeminiCandidateModels(): Promise<string[]> {
  if (candidatesCache && candidatesCache.expiresAt > Date.now()) {
    log.info(`candidates source=cache models=${candidatesCache.models.join("|")}`);
    return candidatesCache.models;
  }
  const startedAt = Date.now();
  const models = await service.resolveCandidates();
  candidatesCache = { models, expiresAt: Date.now() + CACHE_TTL_MS };
  log.info(`candidates source=db models=${models.join("|")} elapsedMs=${Date.now() - startedAt}`);
  return models;
}

export async function createGeminiProviders() {
  return [createGeminiProvider(await getGeminiCandidateModels(), {
    onModelNotFound: (modelId) => {
      log.warn(`model=${modelId} not found, marking unreachable`);
      void markModelUnreachable(modelId, "MODEL_NOT_FOUND").catch(() => undefined);
    },
  })];
}

export async function recordDiscoveredModels(source: AiModelSource, models: DiscoveredModel[]): Promise<void> {
  await service.recordModels(models, source);
  clearAiModelCache();
}

export async function markModelUnreachable(modelId: string, errorCode: string | null): Promise<void> {
  await service.markUnreachable(modelId, errorCode);
  clearAiModelCache();
}

export async function hasAdminGeminiKey(adminId: string): Promise<boolean> {
  return (await db.aiCredentials.count({ where: { userId: adminId, provider: PROVIDER, status: "active" } })) > 0;
}

export type CatalogSyncResult =
  | { ok: true; models: number; at: Date }
  | { ok: false; code: "NO_ADMIN_KEY" | "ENCRYPTION_KEY_MISSING" | "PROVIDER_UNAVAILABLE"; message: string };

/** Refreshes the catalog with the admin's own Gemini key. */
export async function syncGeminiCatalogForAdmin(adminId: string): Promise<CatalogSyncResult> {
  const encryptionKey = process.env.ENCRYPTION_KEY;
  if (!encryptionKey) return { ok: false, code: "ENCRYPTION_KEY_MISSING", message: "Falta ENCRYPTION_KEY en el servidor." };

  const credentials = await db.aiCredentials.findMany({ where: { userId: adminId, provider: PROVIDER, status: "active" }, orderBy: { createdAt: "desc" } });
  if (credentials.length === 0) return { ok: false, code: "NO_ADMIN_KEY", message: "Guarda una key de Gemini para actualizar el listado de modelos." };

  const startedAt = Date.now();
  log.info(`catalog sync start keys=${credentials.length}`);
  let lastMessage = "No pudimos consultar los modelos de Gemini.";
  for (const credential of credentials) {
    let key: string;
    try {
      key = decryptSecret({ ciphertext: credential.encryptedKey, iv: credential.iv, authTag: credential.authTag, keyVersion: credential.keyVersion }, encryptionKey);
    } catch {
      // A key encrypted with another ENCRYPTION_KEY cannot be used: skip it.
      log.warn("catalog sync skipped an undecryptable key");
      continue;
    }
    const result = await listGeminiModels(key, log);
    if (result.ok) {
      await service.recordModels(result.value, "admin_key", { retireMissing: true });
      const at = new Date();
      await service.markSynced(at, adminId);
      clearAiModelCache();
      log.info(`catalog sync ok models=${result.value.length} elapsedMs=${Date.now() - startedAt}`);
      return { ok: true, models: result.value.length, at };
    }
    lastMessage = result.error.message;
    log.warn(`catalog sync key failed code=${result.error.code}`);
    if (result.error.code === "AUTH_INVALID") continue;
  }

  log.error(`catalog sync failed elapsedMs=${Date.now() - startedAt}`);
  return { ok: false, code: "PROVIDER_UNAVAILABLE", message: lastMessage };
}
