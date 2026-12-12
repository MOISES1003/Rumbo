import { describe, expect, it, vi } from "vitest";
import { listAIModels } from "./model-catalog";

describe("listAIModels", () => {
  it("only exposes Google models that support content generation", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        models: [
          {
            name: "models/gemini-test",
            displayName: "Gemini test",
            supportedGenerationMethods: ["generateContent"],
          },
          {
            name: "models/embedding-test",
            supportedGenerationMethods: ["embedContent"],
          },
        ],
      }),
    );

    const result = await listAIModels("google", "test-key", fetcher);

    expect(result).toEqual({
      ok: true,
      value: [{ id: "gemini-test", label: "Gemini test", free: false }],
    });
  });

  it("marks OpenRouter models free only when both listed prices are zero", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        data: [
          {
            id: "provider/free-model",
            name: "Free model",
            pricing: { prompt: "0", completion: "0" },
          },
          {
            id: "provider/paid-model",
            pricing: { prompt: "0.001", completion: "0.002" },
          },
        ],
      }),
    );

    const result = await listAIModels("openrouter", "test-key", fetcher);

    expect(result).toEqual({
      ok: true,
      value: [
        { id: "provider/free-model", label: "Free model", free: true },
        {
          id: "provider/paid-model",
          label: "provider/paid-model",
          free: false,
        },
      ],
    });
  });

  it("rejects provider responses that do not match the catalog schema", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ data: [{ id: 2 }] }));

    const result = await listAIModels("openai", "test-key", fetcher);

    expect(result).toEqual({
      ok: false,
      error: { code: "provider-unavailable" },
    });
  });
});
