import { z } from "zod";

export const providerIdSchema = z.enum(["google", "anthropic", "openai", "groq", "openrouter"]);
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
  code: "RATE_LIMIT" | "AUTH_INVALID" | "RECOVERABLE" | "UNAVAILABLE" | "INVALID_OUTPUT";
  message: string;
}

export type ProviderResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: ProviderError };

export interface LLMProvider {
  id: ProviderId;
  validateKey(key: string): Promise<ProviderResult<void>>;
  generateStructured<T>(options: {
    key: string;
    system: string;
    prompt: string;
    schema: z.ZodType<T>;
    maxTokens: number;
    signal: AbortSignal;
  }): Promise<ProviderResult<T>>;
}

export interface GatewayCredentialStore {
  listActiveForUser(userId: string): Promise<GatewayCredential[]>;
}

export type GatewayResult<T> =
  | { ok: true; value: T; provider: ProviderId; credentialId: string }
  | { ok: false; error: ProviderError };

function isRecoverable(error: ProviderError): boolean {
  return ["RATE_LIMIT", "RECOVERABLE", "UNAVAILABLE"].includes(error.code);
}

function timeoutSignal(timeoutMs: number): { signal: AbortSignal; cancel: () => void } {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  return { signal: controller.signal, cancel: () => clearTimeout(timeout) };
}

export function createAiGateway(options: {
  providers: LLMProvider[];
  credentials: GatewayCredentialStore;
  decryptKey(credential: GatewayCredential): string;
  timeoutMs?: number;
  retries?: number;
}) {
  const providers = new Map(options.providers.map((provider) => [provider.id, provider]));
  const timeoutMs = options.timeoutMs ?? 45_000;
  const retries = options.retries ?? 2;

  return {
    async generateStructured<T>(input: {
      userId: string;
      system: string;
      prompt: string;
      schema: z.ZodType<T>;
      maxTokens: number;
    }): Promise<GatewayResult<T>> {
      const credentials = await options.credentials.listActiveForUser(input.userId);
      let lastError: ProviderError = { code: "UNAVAILABLE", message: "No hay proveedores disponibles." };

      for (const credential of credentials) {
        const provider = providers.get(credential.provider);
        if (!provider) continue;
        const key = options.decryptKey(credential);

        for (let attempt = 0; attempt <= retries; attempt += 1) {
          const timeout = timeoutSignal(timeoutMs);
          const result = await provider.generateStructured({
            key,
            system: input.system,
            prompt: input.prompt,
            schema: input.schema,
            maxTokens: input.maxTokens,
            signal: timeout.signal,
          });
          timeout.cancel();

          if (result.ok) return { ok: true, value: result.value, provider: provider.id, credentialId: credential.id };
          lastError = result.error;
          if (!isRecoverable(result.error)) return result;
        }
      }

      return { ok: false, error: lastError };
    },
  };
}
