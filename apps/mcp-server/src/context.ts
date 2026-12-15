/**
 * Explicit MCP user context (AGENTS.md §9/§13): the stdio server never guesses
 * a user from the database. Set RUMBO_MCP_USER_ID to the registered user's id;
 * write tools additionally require RUMBO_MCP_ALLOW_WRITES=1.
 */
export function getMcpUserId(): string {
  const userId = process.env.RUMBO_MCP_USER_ID?.trim();
  if (!userId) {
    throw new Error("RUMBO_MCP_USER_ID is not configured. Set it to the id of a registered Rumbo user (local stdio only).");
  }
  return userId;
}

export function writesEnabled(): boolean {
  return process.env.RUMBO_MCP_ALLOW_WRITES === "1";
}

export function assertWritesEnabled(): void {
  if (!writesEnabled()) {
    throw new Error("Write tools are disabled. Set RUMBO_MCP_ALLOW_WRITES=1 to allow writes from MCP.");
  }
}
