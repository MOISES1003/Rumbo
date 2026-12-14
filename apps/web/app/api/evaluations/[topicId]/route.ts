import { createEvaluationService } from "@rumbo/core";
import { auth } from "@/lib/auth";
import { createEvaluationRepository } from "@/lib/evaluations";

export async function GET(request: Request, context: { params: { topicId: string } }) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session || session.user.status === "suspended") return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await createEvaluationService(createEvaluationRepository()).historyForUser(session.user.id, context.params.topicId);
  return result.ok ? Response.json(result.value) : Response.json({ error: result.error.code }, { status: 500 });
}
