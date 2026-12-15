/**
 * Shared result type for expected domain failures (AGENTS.md §6, PROJECT_SPEC §11).
 * Every core service returns `Result<T, Code>` instead of throwing; adapters
 * (route handlers, MCP tools) map `error.code` to transport status codes.
 */
export interface AppError<Code extends string = string> {
  code: Code;
  message: string;
}

export type Result<T, Code extends string = string> =
  | { ok: true; value: T }
  | { ok: false; error: AppError<Code> };

export function ok<T>(value: T): { ok: true; value: T } {
  return { ok: true, value };
}

export function err<Code extends string>(code: Code, message: string): { ok: false; error: AppError<Code> } {
  return { ok: false, error: { code, message } };
}
