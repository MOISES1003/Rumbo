import { db } from "@rumbo/db";
import { auth } from "@/lib/auth";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  await db.user.update({
    where: { id: session.user.id },
    data: { onboardingCompleted: true, explorationOnly: true },
  });

  return Response.json({ ok: true });
}
