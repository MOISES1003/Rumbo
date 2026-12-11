import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decryptCredential, encryptCredential } from "./credential-crypto";

const encryptionKey = randomBytes(32).toString("base64");

describe("credential encryption", () => {
  it("encrypts and decrypts a credential without storing it in plaintext", () => {
    const plaintext = "provider-secret-key";
    const encrypted = encryptCredential(plaintext, encryptionKey);

    expect(encrypted.ok).toBe(true);
    if (!encrypted.ok) return;

    expect(encrypted.value.ciphertext).not.toContain(plaintext);
    expect(decryptCredential(encrypted.value, encryptionKey)).toEqual({
      ok: true,
      value: plaintext,
    });
  });

  it("rejects invalid key material and tampered ciphertext", () => {
    expect(encryptCredential("secret", "bad-key")).toEqual({
      ok: false,
      error: { code: "invalid-encryption-key" },
    });

    const encrypted = encryptCredential("secret", encryptionKey);
    if (!encrypted.ok) throw new Error("Encryption unexpectedly failed.");

    expect(
      decryptCredential(
        { ...encrypted.value, authTag: Buffer.alloc(16).toString("base64") },
        encryptionKey,
      ),
    ).toEqual({
      ok: false,
      error: { code: "decryption-failed" },
    });
  });
});
