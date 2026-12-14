import { z } from "zod";
import type { LLMProvider, ProviderResult } from "./gateway";

const jsonResponseSchema = z.object({ choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1) });
const anthropicResponseSchema = z.object({ content: z.array(z.object({ type: z.literal("text"), text: z.string() })).min(1) });
const googleResponseSchema = z.object({ candidates: z.array(z.object({ content: z.object({ parts: z.array(z.object({ text: z.string() })).min(1) }) })).min(1) });

function errorForStatus(status: number): ProviderResult<never> {
  if (status === 401 || status === 403) return { ok: false, error: { code: "AUTH_INVALID", message: "La credencial fue rechazada." } };
  if (status === 429) return { ok: false, error: { code: "RATE_LIMIT", message: "Se alcanzó el límite del proveedor." } };
  return { ok: false, error: { code: "RECOVERABLE", message: "El proveedor no pudo completar la generación." } };
}

async function requestJson(url: string, init: RequestInit): Promise<ProviderResult<unknown>> {
  try {
    const response = await fetch(url, init);
    if (!response.ok) return errorForStatus(response.status);
    return { ok: true, value: await response.json() as unknown };
  } catch { return { ok: false, error: { code: "UNAVAILABLE", message: "El proveedor no está disponible." } }; }
}

function createOpenAiCompatibleProvider(id: "openai" | "groq" | "openrouter", baseUrl: string, model: string): LLMProvider {
  return { id, validateKey: async () => ({ ok: true, value: undefined }), async generateStructured(options) {
    const response = await requestJson(`${baseUrl}/chat/completions`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${options.key}` }, body: JSON.stringify({ model, messages: [{ role: "system", content: options.system }, { role: "user", content: options.prompt }], max_tokens: options.maxTokens, response_format: { type: "json_object" } }), signal: options.signal });
    if (!response.ok) return response;
    const parsed = jsonResponseSchema.safeParse(response.value); if (!parsed.success) return { ok: false, error: { code: "INVALID_OUTPUT", message: "El proveedor devolvió una respuesta inesperada." } };
    try { return { ok: true, value: options.schema.parse(JSON.parse(parsed.data.choices[0].message.content) as unknown) }; } catch { return { ok: false, error: { code: "INVALID_OUTPUT", message: "La respuesta estructurada no es válida." } }; }
  } };
}

export function createHttpProviders(): LLMProvider[] {
  const openAi = createOpenAiCompatibleProvider("openai", "https://api.openai.com/v1", "gpt-4o-mini");
  const groq = createOpenAiCompatibleProvider("groq", "https://api.groq.com/openai/v1", "llama-3.1-8b-instant");
  const openrouter = createOpenAiCompatibleProvider("openrouter", "https://openrouter.ai/api/v1", "openai/gpt-4o-mini");
  const anthropic: LLMProvider = { id: "anthropic", validateKey: async () => ({ ok: true, value: undefined }), async generateStructured(options) {
    const response = await requestJson("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json", "x-api-key": options.key, "anthropic-version": "2023-06-01" }, body: JSON.stringify({ model: "claude-3-5-haiku-latest", max_tokens: options.maxTokens, system: options.system, messages: [{ role: "user", content: options.prompt }] }), signal: options.signal });
    if (!response.ok) return response;
    const parsed = anthropicResponseSchema.safeParse(response.value); if (!parsed.success) return { ok: false, error: { code: "INVALID_OUTPUT", message: "El proveedor devolvió una respuesta inesperada." } };
    try { return { ok: true, value: options.schema.parse(JSON.parse(parsed.data.content[0].text) as unknown) }; } catch { return { ok: false, error: { code: "INVALID_OUTPUT", message: "La respuesta estructurada no es válida." } }; }
  } };
  const google: LLMProvider = { id: "google", validateKey: async () => ({ ok: true, value: undefined }), async generateStructured(options) {
    const response = await requestJson(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${encodeURIComponent(options.key)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ systemInstruction: { parts: [{ text: options.system }] }, contents: [{ parts: [{ text: options.prompt }] }], generationConfig: { maxOutputTokens: options.maxTokens, responseMimeType: "application/json" } }), signal: options.signal });
    if (!response.ok) return response;
    const parsed = googleResponseSchema.safeParse(response.value); if (!parsed.success) return { ok: false, error: { code: "INVALID_OUTPUT", message: "El proveedor devolvió una respuesta inesperada." } };
    try { return { ok: true, value: options.schema.parse(JSON.parse(parsed.data.candidates[0].content.parts[0].text) as unknown) }; } catch { return { ok: false, error: { code: "INVALID_OUTPUT", message: "La respuesta estructurada no es válida." } }; }
  } };
  return [google, anthropic, openAi, groq, openrouter];
}
