import { container } from "@/lib/container";
import { getActiveUserIdFromRequest } from "@/lib/session";

export async function PUT(request: Request, context: { params: { id: string } }) {
  const userId = await getActiveUserIdFromRequest(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await container.studyModules().updateForUser(userId, context.params.id, await request.json());
  return result.ok ? Response.json(result.value) : Response.json({ error: result.error.code, message: result.error.message }, { status: result.error.code === "NOT_FOUND" ? 404 : 400 });
}

export async function PATCH(request: Request, context: { params: { id: string } }) {
  const userId = await getActiveUserIdFromRequest(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await container.studyModules().archiveForUser(userId, context.params.id);
  return result.ok ? Response.json(result.value) : Response.json({ error: result.error.code }, { status: result.error.code === "NOT_FOUND" ? 404 : 400 });
}

export async function DELETE(request: Request, context: { params: { id: string } }) {
  const userId = await getActiveUserIdFromRequest(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await container.studyModules().deleteForUser(userId, context.params.id);
  return result.ok ? new Response(null, { status: 204 }) : Response.json({ error: result.error.code }, { status: result.error.code === "NOT_FOUND" ? 404 : 500 });
}
