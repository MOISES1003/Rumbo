import { db } from "@rumbo/db";
import { getRawSessionFromRequest } from "@/lib/session";

export async function POST(request: Request) {
  const session = await getRawSessionFromRequest(request);
  if (!session) {
    return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  await db.user.update({
    where: { id: session.user.id },
    data: { onboardingCompleted: true, explorationOnly: true },
  });

  return Response.json({ ok: true });
}
