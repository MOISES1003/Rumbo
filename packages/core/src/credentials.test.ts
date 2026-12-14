import { describe, expect, it, vi } from "vitest";
import { createCredentialService, decryptSecret, encryptSecret } from "./credentials";

const encryptionKey = Buffer.alloc(32, 7).toString("base64");

describe("credential encryption", () => {
  it("round trips AES-256-GCM secrets", () => {
    const encrypted = encryptSecret("secret-value", encryptionKey);
    expect(decryptSecret(encrypted, encryptionKey)).toBe("secret-value");
    expect(encrypted.ciphertext).not.toContain("secret-value");
  });
});

describe("credential service", () => {
  it("validates before storing and only returns encrypted metadata", async () => {
    const repository = {
      countActiveByUserId: vi.fn().mockResolvedValue(0),
      create: vi.fn().mockImplementation(async (record) => ({ id: "key-1", ...record, createdAt: new Date(), updatedAt: new Date() })),
      listByUserId: vi.fn(),
      findByIdAndUserId: vi.fn(),
      deleteByIdAndUserId: vi.fn(),
    };
    const service = createCredentialService({
      repository,
      encryptionKey,
      validateKey: vi.fn().mockResolvedValue({ ok: true }),
    });

    const result = await service.addForUser("user-1", { provider: "google", key: "google-secret" });

    expect(result.ok).toBe(true);
    expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ userId: "user-1", last4: "cret" }));
    expect(repository.create.mock.calls[0][0].encryptedKey).not.toBe("google-secret");
  });
});
