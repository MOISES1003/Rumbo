import { createStudyModuleService } from "@rumbo/core";
import { auth } from "@/lib/auth";
import { createStudyModuleRepository } from "@/lib/study-modules";

async function getUser(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session || session.user.status === "suspended") return null;
  return session.user.id;
}

export async function GET(request: Request) {
  const userId = await getUser(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const includeArchived = new URL(request.url).searchParams.get("includeArchived") === "true";
  const result = await createStudyModuleService(createStudyModuleRepository()).listByUserId(userId, includeArchived);
  return result.ok ? Response.json(result.value) : Response.json({ error: result.error.code }, { status: 500 });
}

export async function POST(request: Request) {
  const userId = await getUser(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await createStudyModuleService(createStudyModuleRepository()).createForUser(userId, await request.json());
  return result.ok ? Response.json(result.value, { status: 201 }) : Response.json({ error: result.error.code, message: result.error.message }, { status: result.error.code === "LIMIT_REACHED" ? 409 : 400 });
}
