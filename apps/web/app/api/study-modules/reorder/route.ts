import { container } from "@/lib/container";
import { getActiveUserIdFromRequest } from "@/lib/session";

export async function PUT(request: Request) {
  const userId = await getActiveUserIdFromRequest(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const body = await request.json() as { orderedIds?: unknown };
  const result = await container.studyModules().reorderForUser(userId, body.orderedIds);
  return result.ok ? Response.json(result.value) : Response.json({ error: result.error.code, message: result.error.message }, { status: 400 });
}
