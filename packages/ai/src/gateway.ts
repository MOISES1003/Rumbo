import { z } from "zod";
import { createAiLogger, createAiRequestId, isAiDebugEnabled, type AiLogger } from "./logger";

export const providerIdSchema = z.enum(["google"]);
export type ProviderId = z.infer<typeof providerIdSchema>;

export interface GatewayCredential {
  id: string;
  userId: string;
  provider: ProviderId;
  encryptedKey: string;
  iv: string;
  authTag: string;
  keyVersion: number;
}

export interface ProviderError {
  code:
    | "RATE_LIMIT"
    | "AUTH_INVALID"
    | "UNAVAILABLE"
    | "MODEL_NOT_FOUND"
    | "INVALID_REQUEST"
    | "INVALID_OUTPUT";
  message: string;
  /** Model that produced the error, when the failure is model-specific. */
  model?: string;
  /** The model stopped because it reached maxOutputTokens (output was cut). */
  truncated?: boolean;
}

export type ProviderResult<T> =
  // `model` is the concrete model that produced `value`, when the provider knows it.
  | { ok: true; value: T; model?: string }
  | { ok: false; error: ProviderError };

export interface GenerateStructuredOptions<T> {
  key: string;
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  maxTokens: number;
  /** Shared signal for the whole request: aborts when the total budget expires. */
  signal: AbortSignal;
  /** Slice for a single model call, so one hung model cannot eat the whole budget. */
  perRequestTimeoutMs?: number;
  logger?: AiLogger;
}

export interface LLMProvider {
  id: ProviderId;
  validateKey(key: string): Promise<ProviderResult<void>>;
  generateStructured<T>(options: GenerateStructuredOptions<T>): Promise<ProviderResult<T>>;
}

export interface GatewayCredentialStore {
  listActiveForUser(userId: string): Promise<GatewayCredential[]>;
}

export type GatewayResult<T> =
  // `model` is the concrete model that produced `value`, or null when the provider does not report it.
  | { ok: true; value: T; provider: ProviderId; credentialId: string; model: string | null }
  | { ok: false; error: ProviderError };

export const DEFAULT_TOTAL_BUDGET_MS = 90_000;
export const DEFAULT_PER_REQUEST_TIMEOUT_MS = 25_000;
export const DEFAULT_OUTPUT_RETRIES = 2;
const MAX_OUTPUT_TOKENS_CAP = 16_384;

// Gemini sometimes wraps JSON in markdown or adds prose around it. The retry
// repeats the request with this instruction appended to the user prompt.
const CORRECTION_INSTRUCTION =
  "\n\nCorrección obligatoria: tu respuesta anterior no fue JSON válido o no respetó el esquema pedido. Devuelve ÚNICAMENTE el objeto JSON completo, sin bloques de código, sin texto antes ni después.";

function timeoutMessage(totalBudgetMs: number): string {
  return `La generación de Gemini tardó más de ${Math.round(totalBudgetMs / 1_000)} s. Reintenta en unos minutos o pide al administrador otro modelo.`;
}

function timeoutSignal(timeoutMs: number): { signal: AbortSignal; cancel: () => void } {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  return { signal: controller.signal, cancel: () => clearTimeout(timeout) };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function backoffMs(attempt: number, baseMs: number): number {
  const exponential = baseMs * 2 ** attempt;
  return Math.round(exponential * (0.5 + Math.random() * 0.5));
}

function grownTokens(maxTokens: number): number {
  return Math.min(Math.round(maxTokens * 1.75), MAX_OUTPUT_TOKENS_CAP);
}

export function createAiGateway(options: {
  providers: LLMProvider[];
  credentials: GatewayCredentialStore;
  decryptKey(credential: GatewayCredential): string;
  /** Total budget for the whole request, shared by models, keys and retries. */
  totalBudgetMs?: number;
  /** @deprecated use totalBudgetMs */
  timeoutMs?: number;
  /** Timeout for one model call. */
  perRequestTimeoutMs?: number;
  /** Retries for transient overload (UNAVAILABLE) on the same key. */
  retries?: number;
  /** Retries for a malformed structured output on the same key. */
  outputRetries?: number;
  backoffMs?: number;
}) {
  const providers = new Map(options.providers.map((provider) => [provider.id, provider]));
  const totalBudgetMs = options.totalBudgetMs ?? options.timeoutMs ?? DEFAULT_TOTAL_BUDGET_MS;
  const perRequestTimeoutMs = options.perRequestTimeoutMs ?? DEFAULT_PER_REQUEST_TIMEOUT_MS;
  const retries = options.retries ?? 1;
  const outputRetries = options.outputRetries ?? DEFAULT_OUTPUT_RETRIES;
  const backoffBaseMs = options.backoffMs ?? 750;

  return {
    async generateStructured<T>(input: {
      userId: string;
      system: string;
      prompt: string;
      schema: z.ZodType<T>;
      maxTokens: number;
      requestId?: string;
    }): Promise<GatewayResult<T>> {
      const logger = createAiLogger(input.requestId ?? createAiRequestId());
      const startedAt = Date.now();
      const credentials = await options.credentials.listActiveForUser(input.userId);
      const deadline = startedAt + totalBudgetMs;

      logger.info(`start credentials=${credentials.length} budgetMs=${totalBudgetMs} perRequestMs=${perRequestTimeoutMs} retries=${retries} outputRetries=${outputRetries}`);

      let lastError: ProviderError = { code: "UNAVAILABLE", message: timeoutMessage(totalBudgetMs) };
      let attempted = false;

      for (const [index, credential] of credentials.entries()) {
        const provider = providers.get(credential.provider);
        if (!provider) {
          logger.warn(`key=${index + 1}/${credentials.length} provider=${credential.provider} skipped`);
          continue;
        }
        const key = options.decryptKey(credential);
        let transientAttempts = 0;
        let outputAttempts = 0;
        let maxTokens = input.maxTokens;

        while (true) {
          const remainingMs = deadline - Date.now();
          if (remainingMs <= 0) {
            logger.warn(`budget exhausted elapsedMs=${Date.now() - startedAt}`);
            if (attempted) return { ok: false, error: lastError };
            return { ok: false, error: { code: "UNAVAILABLE", message: timeoutMessage(totalBudgetMs) } };
          }

          const corrected = outputAttempts > 0;
          logger.info(`key=${index + 1}/${credentials.length} attempt=transient:${transientAttempts}/${retries} output:${outputAttempts}/${outputRetries} remainingMs=${remainingMs} maxTokens=${maxTokens}${corrected ? " corrected=true" : ""}`);
          const timeout = timeoutSignal(remainingMs);
          const attemptStartedAt = Date.now();
          attempted = true;
          logger.info(`calling provider ${provider.id} with perRequestTimeoutMs=${perRequestTimeoutMs} remainingMs=${remainingMs}`);
          const result = await provider.generateStructured({
            key,
            system: input.system,
            prompt: corrected ? `${input.prompt}${CORRECTION_INSTRUCTION}` : input.prompt,
            schema: input.schema,
            maxTokens,
            signal: timeout.signal,
            perRequestTimeoutMs,
            logger,
          });
          timeout.cancel();

          if (result.ok) {
            logger.info(`ok key=${index + 1} elapsedMs=${Date.now() - attemptStartedAt} totalMs=${Date.now() - startedAt}`);
            // Full model output is diagnostic-only in development (spec §7); production logs metadata.
            const logValue = isAiDebugEnabled() && process.env.NODE_ENV !== "production" ? JSON.stringify(result.value) : "<metadata-only>";
            logger.info(`return ok value=${logValue} provider=${provider.id} model=${result.model ?? "unknown"}`);
            return { ok: true, value: result.value, provider: provider.id, credentialId: credential.id, model: result.model ?? null };
          }
          lastError = result.error;
          logger.warn(`fail key=${index + 1} code=${lastError.code} model=${lastError.model ?? "none"} truncated=${lastError.truncated === true} elapsedMs=${Date.now() - attemptStartedAt}`);

          // A malformed output is model-specific but recoverable: retry the same key
          // with a correction instruction (and more room when the output was cut).
          if (result.error.code === "INVALID_OUTPUT") {
            if (result.error.truncated) maxTokens = grownTokens(maxTokens);
            outputAttempts += 1;
            if (outputAttempts > outputRetries) break;
            logger.info(`retry invalid output attempt=${outputAttempts}/${outputRetries} maxTokens=${maxTokens}`);
            continue;
          }

          // Rate limit, retired model, rejected request or invalid key: switch
          // credentials instead of burning the budget on the same key.
          if (result.error.code !== "UNAVAILABLE") break;

          transientAttempts += 1;
          if (transientAttempts > retries) break;

          const waitMs = Math.min(backoffMs(transientAttempts - 1, backoffBaseMs), Math.max(deadline - Date.now(), 0));
          if (waitMs > 0) {
            logger.info(`backoff attempt=${transientAttempts} waitMs=${waitMs} remainingMs=${Math.max(deadline - Date.now() - waitMs, 0)}`);
            await delay(waitMs);
          }
        }
      }

      logger.error(`end code=${lastError.code} model=${lastError.model ?? "none"} truncated=${lastError.truncated === true} totalMs=${Date.now() - startedAt}`);
      return { ok: false, error: lastError };
    },
  };
}
