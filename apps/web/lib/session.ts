import { headers } from "next/headers";
import { auth } from "@/lib/auth";

/**
 * Single entry point for Better Auth session reads on the server.
 * Route handlers and pages must use these helpers instead of calling
 * `auth.api.getSession` inline (behavior per caller: raw session vs active user).
 */
export type CurrentSession = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;

/** Raw session from a Route Handler request, or null. Suspended users are included. */
export async function getRawSessionFromRequest(request: Request): Promise<CurrentSession | null> {
  return auth.api.getSession({ headers: request.headers });
}

/** Raw session from the current Server Component / Server Action request, or null. */
export async function getCurrentSession(): Promise<CurrentSession | null> {
  return auth.api.getSession({ headers: headers() });
}

/** User id for active (non-suspended) users from a Route Handler request, or null. */
export async function getActiveUserIdFromRequest(request: Request): Promise<string | null> {
  const session = await getRawSessionFromRequest(request);
  return session && session.user.status !== "suspended" ? session.user.id : null;
}
