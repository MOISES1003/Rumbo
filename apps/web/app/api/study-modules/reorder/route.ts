import { createStudyModuleService } from "@rumbo/core";
import { auth } from "@/lib/auth";
import { createStudyModuleRepository } from "@/lib/study-modules";

export async function PUT(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session || session.user.status === "suspended") return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const body = await request.json() as { orderedIds?: unknown };
  const result = await createStudyModuleService(createStudyModuleRepository()).reorderForUser(session.user.id, body.orderedIds);
  return result.ok ? Response.json(result.value) : Response.json({ error: result.error.code, message: result.error.message }, { status: 400 });
}
