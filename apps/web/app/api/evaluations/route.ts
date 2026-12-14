import { createEvaluationService, createSettingsService } from "@rumbo/core";
import { auth } from "@/lib/auth";
import { createEvaluationRepository } from "@/lib/evaluations";
import { db } from "@rumbo/db";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session || session.user.status === "suspended") return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const passScore = await createSettingsService({ get: async (key) => (await db.appSetting.findUnique({ where: { key } }))?.value }).getPassScore();
  const result = await createEvaluationService(createEvaluationRepository(), passScore).submitForUser(session.user.id, await request.json());
  return result.ok ? Response.json(result.value, { status: 201 }) : Response.json({ error: result.error.code, message: result.error.message }, { status: result.error.code === "TOPIC_NOT_FOUND" ? 404 : 400 });
}
