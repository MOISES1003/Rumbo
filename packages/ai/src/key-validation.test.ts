import { afterEach, describe, expect, it, vi } from "vitest";
import { validateAIKey } from "./key-validation";

const providers = [
  [
    "google",
    "https://generativelanguage.googleapis.com/v1beta/models",
    "x-goog-api-key",
  ],
  ["anthropic", "https://api.anthropic.com/v1/models", "x-api-key"],
  ["openai", "https://api.openai.com/v1/models", "authorization"],
  ["groq", "https://api.groq.com/openai/v1/models", "authorization"],
  ["openrouter", "https://openrouter.ai/api/v1/models", "authorization"],
] as const;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("validateAIKey", () => {
  it.each(providers)(
    "validates %s without putting the key in the URL",
    async (provider, endpoint, header) => {
      const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response(null, { status: 200 }));

      await expect(
        validateAIKey(provider, "  secret-key  ", fetcher),
      ).resolves.toEqual({ ok: true, value: undefined });

      const call = fetcher.mock.calls[0];
      if (!call)
        throw new Error("Expected provider validation to make a request");
      const [url, options] = call;
      expect(url).toBe(endpoint);
      expect(url).not.toContain("secret-key");
      expect(new Headers(options?.headers).get(header)).toContain("secret-key");
    },
  );

  it("reports invalid credentials without returning provider response content", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response("sensitive provider details", { status: 401 }),
      );

    await expect(
      validateAIKey("openai", "secret-key", fetcher),
    ).resolves.toEqual({ ok: false, error: { code: "invalid-key" } });
  });

  it("reports provider outages as an explicit error", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new Error("network"));

    await expect(
      validateAIKey("google", "secret-key", fetcher),
    ).resolves.toEqual({
      ok: false,
      error: { code: "provider-unavailable" },
    });
  });
});
