import { z } from "zod";

const providerSchema = z.enum(["google", "anthropic", "openai", "groq", "openrouter"]);
type AiProvider = z.infer<typeof providerSchema>;
type CredentialValidation = { ok: true } | { ok: false; code: "INVALID_KEY" | "PROVIDER_UNAVAILABLE"; message: string };

const validationEndpoints: Record<AiProvider, string> = {
  google: "https://generativelanguage.googleapis.com/v1beta/models",
  anthropic: "https://api.anthropic.com/v1/models",
  openai: "https://api.openai.com/v1/models",
  groq: "https://api.groq.com/openai/v1/models",
  openrouter: "https://openrouter.ai/api/v1/models",
};

export async function validateProviderKey(provider: AiProvider, key: string): Promise<CredentialValidation> {
  const headers: Record<string, string> = provider === "google"
    ? {}
    : provider === "anthropic"
      ? { "x-api-key": key, "anthropic-version": "2023-06-01" }
      : { Authorization: `Bearer ${key}` };
  const url = provider === "google" ? `${validationEndpoints[provider]}?key=${encodeURIComponent(key)}` : validationEndpoints[provider];

  try {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
    if (response.ok) return { ok: true };
    if (response.status === 401 || response.status === 403) return { ok: false, code: "INVALID_KEY", message: "La key fue rechazada por el proveedor." };
    return { ok: false, code: "PROVIDER_UNAVAILABLE", message: "El proveedor no está disponible ahora." };
  } catch {
    return { ok: false, code: "PROVIDER_UNAVAILABLE", message: "No pudimos validar la key ahora." };
  }
}
