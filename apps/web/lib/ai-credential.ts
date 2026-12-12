import {
  type AIProviderId,
  aiProviderSchema,
  decryptCredential,
} from "@rumbo/core";
import { db } from "@rumbo/db";

export type UserAIKeyError =
  | "key-required"
  | "encryption-not-configured"
  | "decryption-failed";

export async function getUserAIKey(
  userId: string,
  provider: AIProviderId,
): Promise<
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly error: UserAIKeyError }
> {
  const credential = await db.aICredential.findFirst({
    where: {
      userId,
      provider: aiProviderSchema.parse(provider),
      status: "valid",
    },
    select: { encryptedKey: true, iv: true, authTag: true },
  });
  if (!credential) return { ok: false, error: "key-required" };

  const encryptionKey = process.env.ENCRYPTION_KEY;
  if (!encryptionKey) {
    return { ok: false, error: "encryption-not-configured" };
  }

  const decrypted = decryptCredential(
    {
      ciphertext: credential.encryptedKey,
      iv: credential.iv,
      authTag: credential.authTag,
    },
    encryptionKey,
  );
  if (!decrypted.ok) {
    return { ok: false, error: "decryption-failed" };
  }
  return { ok: true, value: decrypted.value };
}
