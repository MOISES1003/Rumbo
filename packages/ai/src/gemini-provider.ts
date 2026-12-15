import { z } from "zod";
import type { GenerateStructuredOptions, LLMProvider, ProviderError, ProviderResult } from "./gateway";
import { createAiLogger, type AiLogger } from "./logger";

const DEFAULT_PER_REQUEST_TIMEOUT_MS = 25_000;

const geminiPartSchema = z.object({
  text: z.string().optional(),
  /** Gemini may return internal reasoning parts before the answer. */
  thought: z.boolean().optional(),
});
const geminiCandidateSchema = z.object({
  content: z.object({ parts: z.array(geminiPartSchema).min(1) }),
  finishReason: z.string().optional(),
  finishMessage: z.string().optional(),
});
const geminiUsageSchema = z.object({
  promptTokenCount: z.number().optional(),
  candidatesTokenCount: z.number().optional(),
  thoughtsTokenCount: z.number().optional(),
  totalTokenCount: z.number().optional(),
});
const geminiResponseSchema = z.object({
  candidates: z.array(geminiCandidateSchema).min(1),
  usageMetadata: geminiUsageSchema.optional(),
});
const geminiModelsSchema = z.object({
  models: z.array(
    z.object({
      name: z.string(),
      displayName: z.string().optional(),
      supportedGenerationMethods: z.array(z.string()).optional(),
    }),
  ),
});

export interface DiscoveredModel {
  id: string;
  displayName: string;
  supportsStructured: boolean;
}

function failure(code: ProviderError["code"], message: string, model?: string, extra: Pick<ProviderError, "truncated"> = {}): ProviderResult<never> {
  return { ok: false, error: { code, message, model, ...extra } };
}

function errorForStatus(status: number, model: string, logger: AiLogger): ProviderResult<never> {
  logger.warn(`HTTP status=${status} model=${model}`);
  if (status === 401 || status === 403) return failure("AUTH_INVALID", "Tu key de Gemini fue rechazada.", model);
  if (status === 429) return failure("RATE_LIMIT", "Tu key de Gemini alcanzó el límite de uso.", model);
  // A retired model or an invalid request never succeeds on retry: skip it.
  if (status === 404) return failure("MODEL_NOT_FOUND", "El modelo de Gemini ya no está disponible.", model);
  if (status === 400) return failure("INVALID_REQUEST", "Gemini rechazó la solicitud.", model);
  return failure("UNAVAILABLE", `Gemini no pudo completar la generación (status ${status}).`, model);
}

/**
 * Gemini sometimes wraps JSON in ```json fences or adds a sentence before it.
 * Every Rumbo schema is an object, so keeping the outermost braces is enough.
 */
export function extractJsonObject(text: string): string {
  let value = text.trim();
  const fenced = value.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced?.[1]) value = fenced[1].trim();
  const start = value.indexOf("{");
  const end = value.lastIndexOf("}");
  if (start !== -1 && end > start) return value.slice(start, end + 1);
  return value;
}

/** `thinkingLevel` only exists on Gemini 3+; older models reject the field. */
function supportsThinkingLevel(model: string): boolean {
  return /^gemini-(3|4)/.test(model);
}

function generationConfig(model: string, maxTokens: number): Record<string, unknown> {
  return {
    maxOutputTokens: maxTokens,
    responseMimeType: "application/json",
    // Thinking tokens count against maxOutputTokens and delay JSON answers.
    // Docs: gemini-3.8-flash supports low|medium|high (not minimal).
    ...(supportsThinkingLevel(model) ? { thinkingConfig: { thinkingLevel: "LOW" } } : {}),
  };
}

interface CallSignal {
  signal: AbortSignal;
  /** True when this call's own timeout fired, not the shared budget. */
  timedOut(): boolean;
  cleanup(): void;
}

function createCallSignal(parent: AbortSignal, timeoutMs: number): CallSignal {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (parent.aborted) controller.abort();
  else parent.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, timeoutMs);
  return {
    signal: controller.signal,
    timedOut: () => !parent.aborted && controller.signal.aborted,
    cleanup: () => {
      clearTimeout(timer);
      parent.removeEventListener("abort", abort);
    },
  };
}

async function requestJson(model: string, url: string, init: RequestInit, context: { parentSignal: AbortSignal; timeoutMs: number; logger: AiLogger }): Promise<ProviderResult<unknown>> {
  // Never log the URL: the API key travels in headers and stack traces can leak it.
  const startedAt = Date.now();
  const call = createCallSignal(context.parentSignal, context.timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: call.signal });
    const elapsedMs = Date.now() - startedAt;
    context.logger.info(`model=${model} status=${response.status} elapsedMs=${elapsedMs}`);
    if (!response.ok) return errorForStatus(response.status, model, context.logger);
    return { ok: true, value: await response.json() as unknown };
  } catch (error) {
    const elapsedMs = Date.now() - startedAt;
    if (call.timedOut()) {
      context.logger.warn(`model=${model} timeoutMs=${context.timeoutMs} elapsedMs=${elapsedMs}`);
      return failure("UNAVAILABLE", `Gemini no respondió en ${Math.round(context.timeoutMs / 1_000)} s.`, model);
    }
    if (context.parentSignal.aborted) {
      context.logger.warn(`model=${model} total budget aborted elapsedMs=${elapsedMs}`);
      return failure("UNAVAILABLE", "La generación de Gemini agotó el tiempo total disponible.", model);
    }
    const name = error instanceof Error ? error.name : "UnknownError";
    const cause = (error as { cause?: { code?: string } }).cause?.code;
    context.logger.error(`model=${model} network error name=${name} cause=${cause ?? "none"} elapsedMs=${elapsedMs}`);
    return failure("UNAVAILABLE", "Gemini no está disponible.", model);
  } finally {
    call.cleanup();
  }
}

function authHeaders(key: string): Record<string, string> {
  return { "Content-Type": "application/json", "x-goog-api-key": key };
}

/** Lists the models of the given Gemini key, keeping only those that generate content. */
export async function listGeminiModels(key: string, logger: AiLogger = createAiLogger("models")): Promise<ProviderResult<DiscoveredModel[]>> {
  const startedAt = Date.now();
  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models", {
      headers: { "x-goog-api-key": key },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return errorForStatus(response.status, "models", logger);
    const parsed = geminiModelsSchema.safeParse(await response.json());
    if (!parsed.success) return failure("INVALID_OUTPUT", "Gemini devolvió un listado de modelos inesperado.");

    const models = parsed.data.models
      .filter((model) => model.supportedGenerationMethods?.includes("generateContent"))
      .map((model) => ({
        id: model.name.replace(/^models\//, ""),
        displayName: model.displayName ?? model.name.replace(/^models\//, ""),
        supportsStructured: true,
      }));

    if (models.length === 0) return failure("MODEL_NOT_FOUND", "Gemini no reportó modelos de generación disponibles.");
    logger.info(`catalog models=${models.length} elapsedMs=${Date.now() - startedAt}`);
    return { ok: true, value: models };
  } catch (error) {
    const name = error instanceof Error ? error.name : "UnknownError";
    logger.error(`catalog listing failed name=${name} elapsedMs=${Date.now() - startedAt}`);
    return failure("UNAVAILABLE", "No pudimos consultar los modelos de Gemini.");
  }
}

export interface GeminiProviderOptions {
  /** Best-effort hook: lets the caller record a retired model for the admin. */
  onModelNotFound?: (model: string) => void;
}

export function createGeminiProvider(candidateModels: string[], providerOptions: GeminiProviderOptions = {}): LLMProvider {
  return {
    id: "google",
    validateKey: async () => ({ ok: true, value: undefined }),
    async generateStructured<T>(options: GenerateStructuredOptions<T>) {
      const logger = options.logger ?? createAiLogger();
      const perRequestTimeoutMs = options.perRequestTimeoutMs ?? DEFAULT_PER_REQUEST_TIMEOUT_MS;
      let lastError: ProviderError = { code: "UNAVAILABLE", message: "La generación de Gemini agotó el tiempo disponible." };
      let sawTruncated = false;

      if (candidateModels.length === 0) {
        logger.error("catalog empty: no candidate models");
        return failure("MODEL_NOT_FOUND", "No hay modelos de Gemini disponibles. Pide al administrador que actualice el catálogo.");
      }

      logger.info(`models=${candidateModels.join("|")} perRequestMs=${perRequestTimeoutMs}`);
      for (const model of candidateModels) {
        if (options.signal.aborted) {
          logger.warn(`total budget aborted before model=${model}`);
          break;
        }

        const response = await requestJson(model, `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: authHeaders(options.key),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: options.system }] },
            contents: [{ parts: [{ text: options.prompt }] }],
            generationConfig: generationConfig(model, options.maxTokens),
          }),
        }, { parentSignal: options.signal, timeoutMs: perRequestTimeoutMs, logger });

        if (!response.ok) {
          lastError = response.error;
          logger.warn(`model=${model} code=${response.error.code} fallback=${model !== candidateModels[candidateModels.length - 1]}`);
          if (response.error.code === "MODEL_NOT_FOUND") {
            try {
              providerOptions.onModelNotFound?.(model);
            } catch {
              // Never let catalog bookkeeping break a generation attempt.
            }
          }
          if (response.error.code === "AUTH_INVALID" || response.error.code === "RATE_LIMIT") break;
          continue;
        }

        const parsed = geminiResponseSchema.safeParse(response.value);
        if (!parsed.success) {
          lastError = { code: "INVALID_OUTPUT", message: "Gemini devolvió una respuesta inesperada.", model };
          logger.error(`model=${model} invalid envelope`);
          continue;
        }

        const candidate = parsed.data.candidates[0];
        const usage = parsed.data.usageMetadata;
        const meta = `finish=${candidate.finishReason ?? "none"} promptTokens=${usage?.promptTokenCount ?? "?"} outputTokens=${usage?.candidatesTokenCount ?? "?"} thoughtTokens=${usage?.thoughtsTokenCount ?? "?"}`;

        // maxOutputTokens covers thinking + answer, so a cut answer is common.
        // The gateway retries with a bigger budget when `truncated` is set.
        if (candidate.finishReason === "MAX_TOKENS") {
          lastError = { code: "INVALID_OUTPUT", message: "La respuesta de la IA se cortó por alcanzar el límite de tokens.", model, truncated: true };
          sawTruncated = true;
          logger.warn(`model=${model} truncated ${meta}`);
          continue;
        }

        const contentText = candidate.content.parts
          .filter((part) => part.thought !== true && typeof part.text === "string")
          .map((part) => part.text ?? "")
          .join("")
          .trim();

        if (contentText.length === 0) {
          const reason = candidate.finishReason ?? "none";
          lastError = {
            code: "INVALID_OUTPUT",
            message: reason === "SAFETY" ? "La IA bloqueó la respuesta por seguridad." : "La IA no devolvió texto utilizable.",
            model,
          };
          logger.warn(`model=${model} empty output reason=${reason} ${meta}`);
          continue;
        }

        const jsonText = extractJsonObject(contentText);
        try {
          const value = options.schema.parse(JSON.parse(jsonText) as unknown);
          logger.info(`model=${model} parsed chars=${contentText.length} ${meta}`);
          return { ok: true, value, model };
        } catch (error) {
          const name = error instanceof Error ? error.name : "UnknownError";
          lastError = { code: "INVALID_OUTPUT", message: "La IA devolvió un formato inválido.", model };
          logger.error(`model=${model} invalid structured output name=${name} ${meta} chars=${contentText.length} jsonChars=${jsonText.length}`);
          continue;
        }
      }

      if (lastError.code === "INVALID_OUTPUT" && sawTruncated) lastError = { ...lastError, truncated: true };
      return { ok: false, error: lastError };
    },
  };
}
