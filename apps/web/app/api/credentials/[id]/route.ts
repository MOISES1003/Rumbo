import { container } from "@/lib/container";
import { getActiveUserIdFromRequest } from "@/lib/session";

export async function DELETE(request: Request, context: { params: { id: string } }) {
  const userId = await getActiveUserIdFromRequest(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (!process.env.ENCRYPTION_KEY) return Response.json({ error: "SERVER_CONFIGURATION" }, { status: 500 });
  const result = await container.credentials().removeForUser(userId, context.params.id);
  if (!result.ok) return Response.json({ error: result.error.code }, { status: 404 });
  return new Response(null, { status: 204 });
}
