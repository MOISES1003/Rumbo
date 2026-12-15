import { container } from "@/lib/container";
import { getActiveUserIdFromRequest } from "@/lib/session";

export async function GET(request: Request) {
  const userId = await getActiveUserIdFromRequest(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const includeArchived = new URL(request.url).searchParams.get("includeArchived") === "true";
  const result = await container.studyModules().listByUserId(userId, includeArchived);
  return result.ok ? Response.json(result.value) : Response.json({ error: result.error.code }, { status: 500 });
}

export async function POST(request: Request) {
  const userId = await getActiveUserIdFromRequest(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await container.studyModules().createForUser(userId, await request.json());
  return result.ok ? Response.json(result.value, { status: 201 }) : Response.json({ error: result.error.code, message: result.error.message }, { status: result.error.code === "LIMIT_REACHED" ? 409 : 400 });
}
