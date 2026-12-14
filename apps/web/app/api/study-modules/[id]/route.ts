import { createStudyModuleService } from "@rumbo/core";
import { auth } from "@/lib/auth";
import { createStudyModuleRepository } from "@/lib/study-modules";

async function getUser(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session || session.user.status === "suspended") return null;
  return session.user.id;
}

export async function PUT(request: Request, context: { params: { id: string } }) {
  const userId = await getUser(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await createStudyModuleService(createStudyModuleRepository()).updateForUser(userId, context.params.id, await request.json());
  return result.ok ? Response.json(result.value) : Response.json({ error: result.error.code, message: result.error.message }, { status: result.error.code === "NOT_FOUND" ? 404 : 400 });
}

export async function PATCH(request: Request, context: { params: { id: string } }) {
  const userId = await getUser(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await createStudyModuleService(createStudyModuleRepository()).archiveForUser(userId, context.params.id);
  return result.ok ? Response.json(result.value) : Response.json({ error: result.error.code }, { status: result.error.code === "NOT_FOUND" ? 404 : 400 });
}

export async function DELETE(request: Request, context: { params: { id: string } }) {
  const userId = await getUser(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await createStudyModuleService(createStudyModuleRepository()).deleteForUser(userId, context.params.id);
  return result.ok ? new Response(null, { status: 204 }) : Response.json({ error: result.error.code }, { status: result.error.code === "NOT_FOUND" ? 404 : 500 });
}
