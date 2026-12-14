import { describe, expect, it, vi } from "vitest";
import { createAiGateway, type LLMProvider } from "./gateway";
import { z } from "zod";

describe("AI gateway failover", () => {
  it("uses the next user key after a rate limit", async () => {
    const first: LLMProvider = {
      id: "google",
      validateKey: vi.fn(),
      generateStructured: vi.fn().mockResolvedValue({ ok: false, error: { code: "RATE_LIMIT", message: "quota" } }),
    };
    const second: LLMProvider = {
      id: "openai",
      validateKey: vi.fn(),
      generateStructured: vi.fn().mockResolvedValue({ ok: true, value: { answer: "ok" } }),
    };
    const gateway = createAiGateway({
      providers: [first, second],
      credentials: { listActiveForUser: vi.fn().mockResolvedValue([
        { id: "key-1", userId: "user-1", provider: "google", encryptedKey: "", iv: "", authTag: "", keyVersion: 1 },
        { id: "key-2", userId: "user-1", provider: "openai", encryptedKey: "", iv: "", authTag: "", keyVersion: 1 },
      ]) },
      decryptKey: (credential) => credential.id,
      retries: 0,
    });

    const result = await gateway.generateStructured({
      userId: "user-1",
      system: "system",
      prompt: "prompt",
      schema: z.object({ answer: z.string() }),
      maxTokens: 100,
    });

    expect(result).toEqual({ ok: true, value: { answer: "ok" }, provider: "openai", credentialId: "key-2" });
  });
});
