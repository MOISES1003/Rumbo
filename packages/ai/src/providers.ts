import { listGeminiModels, type DiscoveredModel } from "./gemini-provider";
import type { ProviderId } from "./gateway";

type CredentialValidation =
  | { ok: true; models?: DiscoveredModel[] }
  | { ok: false; code: "INVALID_KEY" | "PROVIDER_UNAVAILABLE"; message: string };

export async function validateProviderKey(provider: ProviderId, key: string): Promise<CredentialValidation> {
  if (provider !== "google") {
    return { ok: false, code: "INVALID_KEY", message: "Rumbo solo admite keys de Gemini." };
  }

  const result = await listGeminiModels(key);
  if (result.ok) return { ok: true, models: result.value };
  if (result.error.code === "AUTH_INVALID") {
    return { ok: false, code: "INVALID_KEY", message: "La key de Gemini fue rechazada." };
  }
  return { ok: false, code: "PROVIDER_UNAVAILABLE", message: result.error.message };
}
