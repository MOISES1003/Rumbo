import type { AIProviderId, Result } from "@rumbo/core";

export type AIKeyValidationError =
  | { readonly code: "invalid-key" }
  | { readonly code: "provider-unavailable" };

const MODEL_LIST_ENDPOINTS: Record<
  Exclude<AIProviderId, "google" | "anthropic">,
  string
> = {
  openai: "https://api.openai.com/v1/models",
  groq: "https://api.groq.com/openai/v1/models",
  openrouter: "https://openrouter.ai/api/v1/models",
};

function getValidationRequest(
  provider: AIProviderId,
  key: string,
): { readonly url: string; readonly headers: HeadersInit } {
  if (provider === "google") {
    return {
      url: "https://generativelanguage.googleapis.com/v1beta/models",
      headers: { "x-goog-api-key": key },
    };
  }

  if (provider === "anthropic") {
    return {
      url: "https://api.anthropic.com/v1/models",
      headers: {
        "anthropic-version": "2023-06-01",
        "x-api-key": key,
      },
    };
  }

  return {
    url: MODEL_LIST_ENDPOINTS[provider],
    headers: { authorization: `Bearer ${key}` },
  };
}

export async function validateAIKey(
  provider: AIProviderId,
  key: string,
  fetcher: typeof fetch = fetch,
): Promise<Result<void, AIKeyValidationError>> {
  const request = getValidationRequest(provider, key.trim());

  try {
    const response = await fetcher(request.url, {
      method: "GET",
      headers: request.headers,
      signal: AbortSignal.timeout(10_000),
    });

    if (response.ok) return { ok: true, value: undefined };
    if (response.status === 401 || response.status === 403) {
      return { ok: false, error: { code: "invalid-key" } };
    }

    return { ok: false, error: { code: "provider-unavailable" } };
  } catch {
    return { ok: false, error: { code: "provider-unavailable" } };
  }
}
