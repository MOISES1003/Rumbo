/**
 * Browser-safe entry point: only modules free of node:crypto / server-only code,
 * so client components can reuse the same Zod schemas as the server (PROJECT_SPEC §4).
 * Keep this list deliberate — never add `credentials` here.
 */
export * from "./study-modules";
export * from "./profile";
export * from "./topics";
