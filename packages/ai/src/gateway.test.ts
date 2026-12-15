import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAiGateway, type LLMProvider } from "./gateway";
import { z } from "zod";

beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function credential(id: string) {
  return { id, userId: "user-1", provider: "google" as const, encryptedKey: "", iv: "", authTag: "", keyVersion: 1 };
}

describe("AI gateway failover", () => {
  it("uses the next Gemini key after a rate limit", async () => {
    const provider: LLMProvider = {
      id: "google",
      validateKey: vi.fn(),
      generateStructured: vi
        .fn()
        .mockResolvedValueOnce({ ok: false, error: { code: "RATE_LIMIT", message: "quota" } })
        .mockResolvedValueOnce({ ok: true, value: { answer: "ok" } }),
    };
    const gateway = createAiGateway({
      providers: [provider],
      credentials: { listActiveForUser: vi.fn().mockResolvedValue([credential("key-1"), credential("key-2")]) },
      decryptKey: (item) => item.id,
      retries: 2,
      backoffMs: 0,
    });

    const result = await gateway.generateStructured({
      userId: "user-1",
      system: "system",
      prompt: "prompt",
      schema: z.object({ answer: z.string() }),
      maxTokens: 100,
    });

    expect(result).toEqual({ ok: true, value: { answer: "ok" }, provider: "google", credentialId: "key-2", model: null });
    expect(provider.generateStructured).toHaveBeenCalledTimes(2);
  });

  it("does not retry a retired model on the same credential", async () => {
    const provider: LLMProvider = {
      id: "google",
      validateKey: vi.fn(),
      generateStructured: vi.fn().mockResolvedValue({ ok: false, error: { code: "MODEL_NOT_FOUND", message: "retired", model: "gemini-x" } }),
    };
    const gateway = createAiGateway({
      providers: [provider],
      credentials: { listActiveForUser: vi.fn().mockResolvedValue([credential("key-1")]) },
      decryptKey: (item) => item.id,
      retries: 2,
      backoffMs: 0,
    });

    const result = await gateway.generateStructured({
      userId: "user-1",
      system: "system",
      prompt: "prompt",
      schema: z.object({ answer: z.string() }),
      maxTokens: 100,
    });

    expect(result).toEqual({ ok: false, error: { code: "MODEL_NOT_FOUND", message: "retired", model: "gemini-x" } });
    expect(provider.generateStructured).toHaveBeenCalledTimes(1);
  });

  it("retries an overloaded model with backoff until it succeeds", async () => {
    const provider: LLMProvider = {
      id: "google",
      validateKey: vi.fn(),
      generateStructured: vi
        .fn()
        .mockResolvedValueOnce({ ok: false, error: { code: "UNAVAILABLE", message: "overloaded" } })
        .mockResolvedValueOnce({ ok: true, value: { answer: "ok" } }),
    };
    const gateway = createAiGateway({
      providers: [provider],
      credentials: { listActiveForUser: vi.fn().mockResolvedValue([credential("key-1")]) },
      decryptKey: (item) => item.id,
      retries: 1,
      backoffMs: 0,
    });

    const result = await gateway.generateStructured({
      userId: "user-1",
      system: "system",
      prompt: "prompt",
      schema: z.object({ answer: z.string() }),
      maxTokens: 100,
    });

    expect(result).toEqual({ ok: true, value: { answer: "ok" }, provider: "google", credentialId: "key-1", model: null });
    expect(provider.generateStructured).toHaveBeenCalledTimes(2);
  });

  it("propagates the concrete model reported by the provider", async () => {
    const provider: LLMProvider = {
      id: "google",
      validateKey: vi.fn(),
      generateStructured: vi.fn().mockResolvedValue({ ok: true, value: { answer: "ok" }, model: "gemini-fallback" }),
    };
    const gateway = createAiGateway({
      providers: [provider],
      credentials: { listActiveForUser: vi.fn().mockResolvedValue([credential("key-1")]) },
      decryptKey: (item) => item.id,
      backoffMs: 0,
    });

    const result = await gateway.generateStructured({
      userId: "user-1",
      system: "system",
      prompt: "prompt",
      schema: z.object({ answer: z.string() }),
      maxTokens: 100,
    });

    expect(result).toEqual({ ok: true, value: { answer: "ok" }, provider: "google", credentialId: "key-1", model: "gemini-fallback" });
  });

  it("stops before calling the provider when the shared budget is exhausted", async () => {
    const provider: LLMProvider = {
      id: "google",
      validateKey: vi.fn(),
      generateStructured: vi.fn(),
    };
    const gateway = createAiGateway({
      providers: [provider],
      credentials: { listActiveForUser: vi.fn().mockResolvedValue([credential("key-1")]) },
      decryptKey: (item) => item.id,
      timeoutMs: 0,
      retries: 2,
    });

    const result = await gateway.generateStructured({
      userId: "user-1",
      system: "system",
      prompt: "prompt",
      schema: z.object({ answer: z.string() }),
      maxTokens: 100,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("UNAVAILABLE");
    expect(provider.generateStructured).not.toHaveBeenCalled();
  });

  it("gives each model call a slice of the total budget", async () => {
    const generateStructured = vi.fn().mockResolvedValue({ ok: true, value: { answer: "ok" } });
    const provider: LLMProvider = { id: "google", validateKey: vi.fn(), generateStructured };
    const gateway = createAiGateway({
      providers: [provider],
      credentials: { listActiveForUser: vi.fn().mockResolvedValue([credential("key-1")]) },
      decryptKey: (item) => item.id,
      totalBudgetMs: 50_000,
      perRequestTimeoutMs: 20_000,
    });

    const result = await gateway.generateStructured({
      userId: "user-1",
      system: "system",
      prompt: "prompt",
      schema: z.object({ answer: z.string() }),
      maxTokens: 100,
      requestId: "test01",
    });

    expect(result.ok).toBe(true);
    expect(generateStructured).toHaveBeenCalledWith(expect.objectContaining({ perRequestTimeoutMs: 20_000 }));
  });

  it("retries an invalid structured output with a correction instruction", async () => {
    const generateStructured = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, error: { code: "INVALID_OUTPUT", message: "not json" } })
      .mockResolvedValueOnce({ ok: true, value: { answer: "ok" } });
    const provider: LLMProvider = { id: "google", validateKey: vi.fn(), generateStructured };
    const gateway = createAiGateway({
      providers: [provider],
      credentials: { listActiveForUser: vi.fn().mockResolvedValue([credential("key-1")]) },
      decryptKey: (item) => item.id,
      backoffMs: 0,
    });

    const result = await gateway.generateStructured({
      userId: "user-1",
      system: "system",
      prompt: "prompt",
      schema: z.object({ answer: z.string() }),
      maxTokens: 100,
    });

    expect(result.ok).toBe(true);
    expect(generateStructured).toHaveBeenCalledTimes(2);
    const retry = generateStructured.mock.calls[1][0] as { prompt: string; maxTokens: number };
    expect(retry.prompt).toContain("Corrección obligatoria");
    expect(retry.maxTokens).toBe(100);
  });

  it("stops after two invalid-output retries", async () => {
    const generateStructured = vi.fn().mockResolvedValue({ ok: false, error: { code: "INVALID_OUTPUT", message: "not json" } });
    const provider: LLMProvider = { id: "google", validateKey: vi.fn(), generateStructured };
    const gateway = createAiGateway({
      providers: [provider],
      credentials: { listActiveForUser: vi.fn().mockResolvedValue([credential("key-1")]) },
      decryptKey: (item) => item.id,
      backoffMs: 0,
    });

    const result = await gateway.generateStructured({
      userId: "user-1",
      system: "system",
      prompt: "prompt",
      schema: z.object({ answer: z.string() }),
      maxTokens: 100,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("INVALID_OUTPUT");
    expect(generateStructured).toHaveBeenCalledTimes(3);
  });

  it("raises maxTokens when the answer was truncated", async () => {
    const generateStructured = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, error: { code: "INVALID_OUTPUT", message: "cut", truncated: true } })
      .mockResolvedValueOnce({ ok: true, value: { answer: "ok" } });
    const provider: LLMProvider = { id: "google", validateKey: vi.fn(), generateStructured };
    const gateway = createAiGateway({
      providers: [provider],
      credentials: { listActiveForUser: vi.fn().mockResolvedValue([credential("key-1")]) },
      decryptKey: (item) => item.id,
      backoffMs: 0,
    });

    await gateway.generateStructured({
      userId: "user-1",
      system: "system",
      prompt: "prompt",
      schema: z.object({ answer: z.string() }),
      maxTokens: 1000,
    });

    const retry = generateStructured.mock.calls[1][0] as { maxTokens: number };
    expect(retry.maxTokens).toBeGreaterThan(1000);
  });
});
