/**
 * Minimal logger for the AI pipeline. It is verbose in development and silent in
 * production unless `AI_DEBUG=1`. It must never receive keys, prompts, full URLs
 * or model output: callers log ids, statuses, lengths and timings only.
 */
export interface AiLogger {
  readonly reqId: string;
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

type RuntimeEnv = { process?: { env?: Record<string, string | undefined> } };

function debugEnabled(): boolean {
  const env = (globalThis as RuntimeEnv).process?.env ?? {};
  if (env.AI_DEBUG === "0" || env.AI_DEBUG === "false") return false;
  return env.AI_DEBUG === "1" || env.AI_DEBUG === "true" || env.NODE_ENV !== "production";
}

export function createAiRequestId(): string {
  return Math.random().toString(36).slice(2, 8);
}

export function isAiDebugEnabled(): boolean {
  return debugEnabled();
}

export function createAiLogger(reqId: string = createAiRequestId()): AiLogger {
  const enabled = debugEnabled();
  const prefix = `[ai ${reqId}]`;
  return {
    reqId,
    info: (message) => { if (enabled) console.log(`${prefix} ${message}`); },
    warn: (message) => { if (enabled) console.warn(`${prefix} ${message}`); },
    error: (message) => { if (enabled) console.error(`${prefix} ${message}`); },
  };
}
