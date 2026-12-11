import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { z } from "zod";
import type { Result } from "./index";

const encryptionKeySchema = z.string().min(1);

export interface EncryptedCredential {
  readonly ciphertext: string;
  readonly iv: string;
  readonly authTag: string;
}

export type CredentialCryptoError =
  | { readonly code: "invalid-encryption-key" }
  | { readonly code: "decryption-failed" };

function decodeEncryptionKey(
  value: string,
): Result<Buffer, CredentialCryptoError> {
  const parsed = encryptionKeySchema.safeParse(value);
  if (!parsed.success) {
    return { ok: false, error: { code: "invalid-encryption-key" } };
  }

  const key = Buffer.from(parsed.data, "base64");
  if (key.length !== 32 || key.toString("base64") !== parsed.data) {
    return { ok: false, error: { code: "invalid-encryption-key" } };
  }

  return { ok: true, value: key };
}

export function encryptCredential(
  plaintext: string,
  encryptionKey: string,
): Result<EncryptedCredential, CredentialCryptoError> {
  const decodedKey = decodeEncryptionKey(encryptionKey);
  if (!decodedKey.ok) return decodedKey;

  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", decodedKey.value, iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);

  return {
    ok: true,
    value: {
      ciphertext: ciphertext.toString("base64"),
      iv: iv.toString("base64"),
      authTag: cipher.getAuthTag().toString("base64"),
    },
  };
}

export function decryptCredential(
  credential: EncryptedCredential,
  encryptionKey: string,
): Result<string, CredentialCryptoError> {
  const decodedKey = decodeEncryptionKey(encryptionKey);
  if (!decodedKey.ok) return decodedKey;

  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      decodedKey.value,
      Buffer.from(credential.iv, "base64"),
    );
    decipher.setAuthTag(Buffer.from(credential.authTag, "base64"));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(credential.ciphertext, "base64")),
      decipher.final(),
    ]);

    return { ok: true, value: plaintext.toString("utf8") };
  } catch {
    return { ok: false, error: { code: "decryption-failed" } };
  }
}
