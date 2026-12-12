import type { AIProviderId, Result } from "@rumbo/core";
import { z } from "zod";

export interface AIModel {
  readonly id: string;
  readonly label: string;
  readonly free: boolean;
}

export type AIModelCatalogError =
  | { readonly code: "invalid-key" }
  | { readonly code: "provider-unavailable" };

const openAIModelsSchema = z.object({
  data: z.array(z.object({ id: z.string().min(1) }).passthrough()),
});

const anthropicModelsSchema = z.object({
  data: z
    .array(
      z
        .object({ id: z.string().min(1), display_name: z.string().optional() })
        .passthrough(),
    )
    .min(1),
});

const googleModelsSchema = z.object({
  models: z.array(
    z
      .object({
        name: z.string().min(1),
        displayName: z.string().optional(),
        supportedGenerationMethods: z.array(z.string()).optional(),
      })
      .passthrough(),
  ),
});

const openRouterModelsSchema = z.object({
  data: z
    .array(
      z
        .object({
          id: z.string().min(1),
          name: z.string().optional(),
          pricing: z
            .object({
              prompt: z.union([z.string(), z.number()]).optional(),
              completion: z.union([z.string(), z.number()]).optional(),
            })
            .optional(),
        })
        .passthrough(),
    )
    .min(1),
});

interface ModelRequest {
  readonly url: string;
  readonly headers: HeadersInit;
}

function getModelRequest(provider: AIProviderId, key: string): ModelRequest {
  if (provider === "google") {
    return {
      url: "https://generativelanguage.googleapis.com/v1beta/models",
      headers: { "x-goog-api-key": key },
    };
  }

  if (provider === "anthropic") {
    return {
      url: "https://api.anthropic.com/v1/models?limit=100",
      headers: {
        "anthropic-version": "2023-06-01",
        "x-api-key": key,
      },
    };
  }

  const urls = {
    openai: "https://api.openai.com/v1/models",
    groq: "https://api.groq.com/openai/v1/models",
    openrouter: "https://openrouter.ai/api/v1/models",
  } satisfies Record<Exclude<AIProviderId, "google" | "anthropic">, string>;

  return {
    url: urls[provider],
    headers: { authorization: `Bearer ${key}` },
  };
}

function parseModels(
  provider: AIProviderId,
  value: unknown,
): readonly AIModel[] | null {
  if (provider === "google") {
    const parsed = googleModelsSchema.safeParse(value);
    if (!parsed.success) return null;
    return parsed.data.models
      .filter((model) =>
        model.supportedGenerationMethods?.includes("generateContent"),
      )
      .map((model) => ({
        id: model.name.replace(/^models\//, ""),
        label: model.displayName ?? model.name,
        free: false,
      }));
  }

  if (provider === "anthropic") {
    const parsed = anthropicModelsSchema.safeParse(value);
    if (!parsed.success) return null;
    return parsed.data.data.map((model) => ({
      id: model.id,
      label: model.display_name ?? model.id,
      free: false,
    }));
  }

  if (provider === "openrouter") {
    const parsed = openRouterModelsSchema.safeParse(value);
    if (!parsed.success) return null;
    return parsed.data.data.map((model) => ({
      id: model.id,
      label: model.name ?? model.id,
      free:
        Number(model.pricing?.prompt) === 0 &&
        Number(model.pricing?.completion) === 0,
    }));
  }

  const parsed = openAIModelsSchema.safeParse(value);
  if (!parsed.success) return null;
  return parsed.data.data.map((model) => ({
    id: model.id,
    label: model.id,
    free: false,
  }));
}

export async function listAIModels(
  provider: AIProviderId,
  key: string,
  fetcher: typeof fetch = fetch,
): Promise<Result<readonly AIModel[], AIModelCatalogError>> {
  try {
    const request = getModelRequest(provider, key.trim());
    const response = await fetcher(request.url, {
      method: "GET",
      headers: request.headers,
      signal: AbortSignal.timeout(10_000),
    });

    if (response.status === 401 || response.status === 403) {
      return { ok: false, error: { code: "invalid-key" } };
    }
    if (!response.ok) {
      return { ok: false, error: { code: "provider-unavailable" } };
    }

    const models = parseModels(provider, await response.json());
    if (!models || models.length === 0) {
      return { ok: false, error: { code: "provider-unavailable" } };
    }
    return { ok: true, value: models };
  } catch {
    return { ok: false, error: { code: "provider-unavailable" } };
  }
}
