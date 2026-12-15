import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";
import { z } from "zod";
import type { Result } from "./result";

export const aiProviderSchema = z.literal("google");
export const credentialStatusSchema = z.enum(["active", "revoked", "expired"]);
export const credentialInputSchema = z.object({
  provider: aiProviderSchema,
  key: z.string().trim().min(1).max(10_000),
});

export type AiProvider = z.infer<typeof aiProviderSchema>;
export type CredentialStatus = z.infer<typeof credentialStatusSchema>;

export interface EncryptedSecret {
  ciphertext: string;
  iv: string;
  authTag: string;
  keyVersion: number;
}

export interface CredentialRecord {
  id: string;
  userId: string;
  provider: AiProvider;
  encryptedKey: string;
  iv: string;
  authTag: string;
  keyVersion: number;
  last4: string;
  status: CredentialStatus;
  lastCheckedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CredentialRepository {
  countActiveByUserId(userId: string): Promise<number>;
  create(input: Omit<CredentialRecord, "id" | "createdAt" | "updatedAt">): Promise<CredentialRecord>;
  listByUserId(userId: string): Promise<CredentialRecord[]>;
  findByIdAndUserId(id: string, userId: string): Promise<CredentialRecord | null>;
  deleteByIdAndUserId(id: string, userId: string): Promise<boolean>;
}

export interface DiscoveredModel {
  id: string;
  displayName: string;
  supportsStructured: boolean;
}

export interface CredentialValidationResult {
  ok: true;
  models?: DiscoveredModel[];
}

export interface CredentialValidationError {
  ok: false;
  code: "INVALID_KEY" | "PROVIDER_UNAVAILABLE";
  message: string;
}

export type CredentialValidation = CredentialValidationResult | CredentialValidationError;

export type CredentialErrorCode =
  | "INVALID_INPUT"
  | "KEY_LIMIT_REACHED"
  | "INVALID_KEY"
  | "PROVIDER_UNAVAILABLE"
  | "NOT_FOUND";

export type CredentialResult<T> = Result<T, CredentialErrorCode>;

/** Diagnostics only in development; never logs keys or full provider payloads (spec §7). */
function logDiagnostic(message: string): void {
  if (process.env.NODE_ENV !== "production") console.log(`[Credential Service] ${message}`);
}

function decodeEncryptionKey(value: string): Buffer {
  const key = Buffer.from(value, "base64");
  if (key.length !== 32) throw new Error("ENCRYPTION_KEY must decode to 32 bytes.");
  return key;
}

export function encryptSecret(value: string, encryptionKey: string, keyVersion = 1): EncryptedSecret {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", decodeEncryptionKey(encryptionKey), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return {
    ciphertext: ciphertext.toString("base64"),
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
    keyVersion,
  };
}

export function decryptSecret(secret: EncryptedSecret, encryptionKey: string): string {
  const decipher = createDecipheriv("aes-256-gcm", decodeEncryptionKey(encryptionKey), Buffer.from(secret.iv, "base64"));
  decipher.setAuthTag(Buffer.from(secret.authTag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(secret.ciphertext, "base64")), decipher.final()]).toString("utf8");
}

export function createCredentialService(options: {
  repository: CredentialRepository;
  encryptionKey: string;
  maxKeys?: number;
  validateKey(provider: AiProvider, key: string): Promise<CredentialValidation>;
  /** Best-effort catalog update; a failure here must never block saving the key. */
  onModelsDiscovered?(provider: AiProvider, models: DiscoveredModel[]): Promise<void>;
}) {
  const maxKeys = options.maxKeys ?? 3;

  return {
    async addForUser(userId: string, input: unknown): Promise<CredentialResult<CredentialRecord>> {
      const parsed = credentialInputSchema.safeParse(input);
      if (!parsed.success) {
        return { ok: false, error: { code: "INVALID_INPUT", message: "La key no es válida." } };
      }
      const activeCount = await options.repository.countActiveByUserId(userId);
      logDiagnostic(`Active keys count for user ${userId}: ${activeCount}`);
      if (activeCount >= maxKeys) {
        return { ok: false, error: { code: "KEY_LIMIT_REACHED", message: "Has alcanzado el límite de keys." } };
      }

      logDiagnostic(`Validating key with provider: ${parsed.data.provider}`);
      const validation = await options.validateKey(parsed.data.provider, parsed.data.key);
      if (!validation.ok) return { ok: false, error: { code: validation.code, message: validation.message } };

      if (validation.models?.length && options.onModelsDiscovered) {
        try {
          await options.onModelsDiscovered(parsed.data.provider, validation.models);
        } catch (error) {
          console.error("[Credential Service] Could not update the model catalog:", error instanceof Error ? error.name : "UnknownError");
        }
      }

      const encrypted = encryptSecret(parsed.data.key, options.encryptionKey);
      const record = await options.repository.create({
        userId,
        provider: parsed.data.provider,
        encryptedKey: encrypted.ciphertext,
        iv: encrypted.iv,
        authTag: encrypted.authTag,
        keyVersion: encrypted.keyVersion,
        last4: parsed.data.key.slice(-4),
        status: "active",
        lastCheckedAt: new Date(),
      });
      logDiagnostic(`Record saved successfully with ID: ${record.id}`);
      return { ok: true, value: record };
    },

    async listForUser(userId: string): Promise<CredentialRecord[]> {
      return options.repository.listByUserId(userId);
    },

    async removeForUser(userId: string, id: string): Promise<CredentialResult<true>> {
      const deleted = await options.repository.deleteByIdAndUserId(id, userId);
      return deleted
        ? { ok: true, value: true }
        : { ok: false, error: { code: "NOT_FOUND", message: "La key no existe." } };
    },

    async revealForUser(userId: string, id: string): Promise<CredentialResult<string>> {
      const record = await options.repository.findByIdAndUserId(id, userId);
      if (!record) return { ok: false, error: { code: "NOT_FOUND", message: "La key no existe." } };
      return { ok: true, value: decryptSecret({ ciphertext: record.encryptedKey, iv: record.iv, authTag: record.authTag, keyVersion: record.keyVersion }, options.encryptionKey) };
    },
  };
}
