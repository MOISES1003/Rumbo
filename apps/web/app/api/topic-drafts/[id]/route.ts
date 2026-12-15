import { container } from "@/lib/container";
import { getActiveUserIdFromRequest } from "@/lib/session";

async function serviceFor(request: Request) {
  const userId = await getActiveUserIdFromRequest(request);
  if (!userId) return null;
  return { userId, service: container.topics() };
}

export async function GET(request: Request, context: { params: { id: string } }) {
  const contextValue = await serviceFor(request); if (!contextValue) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await contextValue.service.getDraftForUser(contextValue.userId, context.params.id);
  return result.ok ? Response.json(result.value) : Response.json({ error: result.error.code }, { status: 404 });
}

export async function PUT(request: Request, context: { params: { id: string } }) {
  const contextValue = await serviceFor(request); if (!contextValue) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await contextValue.service.updateDraftForUser(contextValue.userId, context.params.id, await request.json());
  return result.ok ? Response.json(result.value) : Response.json({ error: result.error.code, message: result.error.message }, { status: result.error.code === "NOT_FOUND" ? 404 : 400 });
}

export async function DELETE(request: Request, context: { params: { id: string } }) {
  const contextValue = await serviceFor(request); if (!contextValue) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await contextValue.service.cancelDraftForUser(contextValue.userId, context.params.id);
  return result.ok ? new Response(null, { status: 204 }) : Response.json({ error: result.error.code }, { status: 404 });
}
