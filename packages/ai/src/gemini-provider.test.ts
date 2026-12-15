import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createGeminiProvider, listGeminiModels } from "./gemini-provider";

const schema = z.object({ title: z.string() });

function provider() {
  return createGeminiProvider(["gemini-3.8-flash"]);
}

function request() {
  return { key: "secret-key", system: "system", prompt: "prompt", schema, maxTokens: 100, signal: new AbortController().signal };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

describe("Gemini provider", () => {
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("reports a retired model without retrying it", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ error: { code: 404, status: "NOT_FOUND" } }, 404));
    vi.stubGlobal("fetch", fetchMock);
    const onModelNotFound = vi.fn();

    const result = await createGeminiProvider(["gemini-3.8-flash"], { onModelNotFound }).generateStructured(request());

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("MODEL_NOT_FOUND");
      expect(result.error.model).toBe("gemini-3.8-flash");
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onModelNotFound).toHaveBeenCalledWith("gemini-3.8-flash");
  });

  it("classifies an overloaded model as UNAVAILABLE", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: { code: 503, status: "UNAVAILABLE" } }, 503)));

    const result = await provider().generateStructured(request());

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("UNAVAILABLE");
  });

  it("classifies quota errors as RATE_LIMIT", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: { code: 429, status: "RESOURCE_EXHAUSTED" } }, 429)));

    const result = await provider().generateStructured(request());

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("RATE_LIMIT");
  });

  it("sends the key in a header, never in the URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ candidates: [{ content: { parts: [{ text: JSON.stringify({ title: "ok" }) }] } }] }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await provider().generateStructured(request());

    expect(result).toEqual({ ok: true, value: { title: "ok" }, model: "gemini-3.8-flash" });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).not.toContain("key=");
    expect(init.headers).toMatchObject({ "x-goog-api-key": "secret-key" });
  });

  it("never logs the API key", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: { code: 503, status: "UNAVAILABLE" } }, 503)));

    await provider().generateStructured(request());

    const logged = [...vi.mocked(console.log).mock.calls, ...vi.mocked(console.warn).mock.calls, ...vi.mocked(console.error).mock.calls].flat().join(" ");
    expect(logged).not.toContain("secret-key");
    expect(logged).not.toContain("key=");
  });

  it("times out a hung model and falls through to the next candidate", async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockImplementationOnce((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
        init.signal?.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
      }))
      .mockResolvedValueOnce(jsonResponse({ candidates: [{ content: { parts: [{ text: JSON.stringify({ title: "ok" }) }] } }] }));
    vi.stubGlobal("fetch", fetchMock);

    try {
      const pending = createGeminiProvider(["slow-model", "gemini-3.8-flash"]).generateStructured({ ...request(), perRequestTimeoutMs: 1_000 });
      await vi.advanceTimersByTimeAsync(1_000);
      const result = await pending;

      // The model reported is the candidate that actually answered, not the first tried.
      expect(result).toEqual({ ok: true, value: { title: "ok" }, model: "gemini-3.8-flash" });
      expect(fetchMock).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("reports a per-request timeout as UNAVAILABLE without blaming the whole budget", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })));
    })));

    try {
      const pending = provider().generateStructured({ ...request(), perRequestTimeoutMs: 1_000 });
      await vi.advanceTimersByTimeAsync(1_000);
      const result = await pending;

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe("UNAVAILABLE");
        expect(result.error.message).toContain("no respondió en");
      }
    } finally {
      vi.useRealTimers();
    }
  });

  it("extracts JSON wrapped in markdown fences and prose", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({
      candidates: [{ content: { parts: [{ text: "Aquí tienes el resultado:\n```json\n{\"title\":\"ok\"}\n```\nEspero que sirva." }] } }],
    })));

    const result = await provider().generateStructured(request());

    expect(result).toEqual({ ok: true, value: { title: "ok" }, model: "gemini-3.8-flash" });
  });

  it("joins answer parts and ignores thought parts", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({
      candidates: [{
        content: {
          parts: [
            { text: "razonamiento interno", thought: true },
            { text: "{\"title\":" },
            { text: "\"ok\"}" },
          ],
        },
      }],
    })));

    const result = await provider().generateStructured(request());

    expect(result).toEqual({ ok: true, value: { title: "ok" }, model: "gemini-3.8-flash" });
  });

  it("marks a MAX_TOKENS answer as a truncated invalid output", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({
      candidates: [{ content: { parts: [{ text: "{\"title\":\"corta" }] }, finishReason: "MAX_TOKENS" }],
      usageMetadata: { promptTokenCount: 20, candidatesTokenCount: 100, thoughtsTokenCount: 300 },
    })));

    const result = await provider().generateStructured(request());

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("INVALID_OUTPUT");
      expect(result.error.truncated).toBe(true);
    }
  });

  it("only sends thinkingLevel to models that support it", async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse({ candidates: [{ content: { parts: [{ text: JSON.stringify({ title: "ok" }) }] } }] })));
    vi.stubGlobal("fetch", fetchMock);

    await provider().generateStructured(request());
    const currentBody = JSON.parse(String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body)) as { generationConfig: { thinkingConfig?: unknown } };
    expect(currentBody.generationConfig.thinkingConfig).toEqual({ thinkingLevel: "LOW" });

    fetchMock.mockClear();
    await createGeminiProvider(["gemini-2.5-flash"]).generateStructured(request());
    const olderBody = JSON.parse(String((fetchMock.mock.calls[0] as [string, RequestInit])[1].body)) as { generationConfig: { thinkingConfig?: unknown } };
    expect(olderBody.generationConfig.thinkingConfig).toBeUndefined();
  });
});

describe("Gemini model listing", () => {
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("keeps only models that support generateContent", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      models: [
        { name: "models/gemini-3.8-flash", displayName: "Gemini 3.8 Flash", supportedGenerationMethods: ["generateContent", "countTokens"] },
        { name: "models/text-embedding-004", displayName: "Embedding", supportedGenerationMethods: ["embedContent"] },
      ],
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await listGeminiModels("secret-key");

    expect(result).toEqual({ ok: true, value: [{ id: "gemini-3.8-flash", displayName: "Gemini 3.8 Flash", supportsStructured: true }] });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.headers).toMatchObject({ "x-goog-api-key": "secret-key" });
  });

  it("maps a rejected key to AUTH_INVALID", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: { code: 403, status: "PERMISSION_DENIED" } }, 403)));

    const result = await listGeminiModels("secret-key");

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("AUTH_INVALID");
  });
});
