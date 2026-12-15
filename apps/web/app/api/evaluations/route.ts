import { container } from "@/lib/container";
import { getActiveUserIdFromRequest } from "@/lib/session";

export async function POST(request: Request) {
  const userId = await getActiveUserIdFromRequest(request);
  if (!userId) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const passScore = await container.settings().getPassScore();
  const result = await container.evaluations(passScore).submitForUser(userId, await request.json());
  return result.ok ? Response.json(result.value, { status: 201 }) : Response.json({ error: result.error.code, message: result.error.message }, { status: result.error.code === "TOPIC_NOT_FOUND" ? 404 : 400 });
}
