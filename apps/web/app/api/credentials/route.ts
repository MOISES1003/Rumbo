import type { CredentialRecord } from "@rumbo/core";
import { container } from "@/lib/container";
import { getActiveUserIdFromRequest } from "@/lib/session";

function publicCredential(record: CredentialRecord) {
  return { id: record.id, provider: record.provider, last4: record.last4, status: record.status, lastCheckedAt: record.lastCheckedAt };
}

export async function GET(request: Request) {
  const userId = await getActiveUserIdFromRequest(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const records = await container.credentials().listForUser(userId);
  return Response.json(records.map(publicCredential));
}

export async function POST(request: Request) {
  try {
    const userId = await getActiveUserIdFromRequest(request);
    if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
    const body = await request.json();
    const result = await container.credentials().addForUser(userId, { provider: "google", key: typeof body?.key === "string" ? body.key : "" });
    if (!result.ok) {
      return Response.json({ error: result.error.code, message: result.error.message }, { status: 400 });
    }
    return Response.json(publicCredential(result.value), { status: 201 });
  } catch (err) {
    console.error("[API Credentials] UNCAUGHT ERROR in POST /api/credentials:", err instanceof Error ? err.name : "UnknownError");
    return Response.json({ error: "INTERNAL_SERVER_ERROR", message: String(err) }, { status: 500 });
  }
}
