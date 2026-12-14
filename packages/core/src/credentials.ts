import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";
import { z } from "zod";

export const aiProviderSchema = z.enum(["google", "anthropic", "openai", "groq", "openrouter"]);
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

export interface CredentialValidationResult {
  ok: true;
}

export interface CredentialValidationError {
  ok: false;
  code: "INVALID_KEY" | "PROVIDER_UNAVAILABLE";
  message: string;
}

export type CredentialValidation = CredentialValidationResult | CredentialValidationError;

export type CredentialResult<T> =
  | { ok: true; value: T }
  | { ok: false; code: string; message: string };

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
}) {
  const maxKeys = options.maxKeys ?? 3;

  return {
    async addForUser(userId: string, input: unknown): Promise<CredentialResult<CredentialRecord>> {
      const parsed = credentialInputSchema.safeParse(input);
      if (!parsed.success) return { ok: false, code: "INVALID_INPUT", message: "La key no es válida." };
      if (await options.repository.countActiveByUserId(userId) >= maxKeys) {
        return { ok: false, code: "KEY_LIMIT_REACHED", message: "Has alcanzado el límite de keys." };
      }

      const validation = await options.validateKey(parsed.data.provider, parsed.data.key);
      if (!validation.ok) return validation;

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
      return { ok: true, value: record };
    },

    async listForUser(userId: string): Promise<CredentialRecord[]> {
      return options.repository.listByUserId(userId);
    },

    async removeForUser(userId: string, id: string): Promise<CredentialResult<true>> {
      const deleted = await options.repository.deleteByIdAndUserId(id, userId);
      return deleted
        ? { ok: true, value: true }
        : { ok: false, code: "NOT_FOUND", message: "La key no existe." };
    },

    async revealForUser(userId: string, id: string): Promise<CredentialResult<string>> {
      const record = await options.repository.findByIdAndUserId(id, userId);
      if (!record) return { ok: false, code: "NOT_FOUND", message: "La key no existe." };
      return { ok: true, value: decryptSecret({ ciphertext: record.encryptedKey, iv: record.iv, authTag: record.authTag, keyVersion: record.keyVersion }, options.encryptionKey) };
    },
  };
}
