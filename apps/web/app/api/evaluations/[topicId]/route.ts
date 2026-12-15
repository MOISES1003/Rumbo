import { container } from "@/lib/container";
import { getActiveUserIdFromRequest } from "@/lib/session";

export async function GET(request: Request, context: { params: { topicId: string } }) {
  const userId = await getActiveUserIdFromRequest(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await container.evaluations().historyForUser(userId, context.params.topicId);
  return result.ok ? Response.json(result.value) : Response.json({ error: result.error.code }, { status: 500 });
}
