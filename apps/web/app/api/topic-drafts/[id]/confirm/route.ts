import { container } from "@/lib/container";
import { getActiveUserIdFromRequest } from "@/lib/session";

export async function POST(request: Request, context: { params: { id: string } }) {
  const userId = await getActiveUserIdFromRequest(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await container.topics().confirmDraftForUser(userId, context.params.id, await request.json());
  return result.ok ? Response.json(result.value, { status: 201 }) : Response.json({ error: result.error.code, message: result.error.message }, { status: result.error.code === "NOT_FOUND" ? 404 : 400 });
}
