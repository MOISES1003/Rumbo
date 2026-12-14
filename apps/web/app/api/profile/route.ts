import { createLearnerProfileService, learnerProfileSchema } from "@rumbo/core";
import { db } from "@rumbo/db";
import { auth } from "@/lib/auth";

function createProfileService() {
  return createLearnerProfileService({
    async findByUserId(userId) {
      const row = await db.learnerProfile.findUnique({ where: { userId } });
      if (!row) return null;
      const parsed = learnerProfileSchema.safeParse({
        goal: row.goal,
        workContext: row.workContext,
        level: row.level,
        language: row.language,
        style: row.style,
        customRules: row.customRules,
        practiceCount: row.practiceCount,
      });
      if (!parsed.success) return null;
      return { ...parsed.data, id: row.id, userId: row.userId, createdAt: row.createdAt, updatedAt: row.updatedAt };
    },
    async upsertByUserId(userId, profile) {
      const row = await db.learnerProfile.upsert({
        where: { userId },
        create: { userId, ...profile },
        update: profile,
      });
      return { ...profile, id: row.id, userId: row.userId, createdAt: row.createdAt, updatedAt: row.updatedAt };
    },
  });
}

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (session.user.status === "suspended") return Response.json({ error: "SUSPENDED" }, { status: 403 });

  const result = await createProfileService().getByUserId(session.user.id);
  if (!result.ok) return Response.json({ error: result.error.code }, { status: 404 });
  return Response.json(result.value);
}

export async function PUT(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (session.user.status === "suspended") return Response.json({ error: "SUSPENDED" }, { status: 403 });

  const result = await createProfileService().saveByUserId(session.user.id, await request.json());
  if (!result.ok) return Response.json({ error: result.error.code }, { status: 400 });
  return Response.json(result.value);
}
