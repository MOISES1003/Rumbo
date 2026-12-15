import { db } from "@rumbo/db";
import { getCurrentSession } from "@/lib/session";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (session.user.status === "suspended") return Response.json({ error: "SUSPENDED" }, { status: 403 });

  const userId = session.user.id;

  const [user, profile, modules, topics, attempts, credentials] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { id: true, email: true, name: true, role: true, createdAt: true } }),
    db.learnerProfile.findUnique({ where: { userId } }),
    db.studyModule.findMany({ where: { userId } }),
    db.topic.findMany({ where: { userId } }),
    db.evaluationAttempt.findMany({ where: { userId } }),
    db.aiCredentials.findMany({ where: { userId }, select: { provider: true, last4: true, status: true, createdAt: true } }),
  ]);

  const exportData = {
    exportedAt: new Date().toISOString(),
    user,
    learnerProfile: profile,
    studyModules: modules,
    topics,
    evaluationAttempts: attempts,
    aiCredentials: credentials,
  };

  return new Response(JSON.stringify(exportData, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="rumbo-export-${userId.slice(0, 8)}.json"`,
    },
  });
}
