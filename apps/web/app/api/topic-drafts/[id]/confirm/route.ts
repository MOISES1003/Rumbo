import { createTopicService } from "@rumbo/core";
import { auth } from "@/lib/auth";
import { createTopicRepository } from "@/lib/topics";

export async function POST(request: Request, context: { params: { id: string } }) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session || session.user.status === "suspended") return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await createTopicService(createTopicRepository()).confirmDraftForUser(session.user.id, context.params.id, await request.json());
  return result.ok ? Response.json(result.value, { status: 201 }) : Response.json({ error: result.error.code, message: result.error.message }, { status: result.error.code === "NOT_FOUND" ? 404 : 400 });
}
