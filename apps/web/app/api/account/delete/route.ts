import { db } from "@rumbo/db";
import { getRawSessionFromRequest } from "@/lib/session";

export async function DELETE(request: Request) {
  const session = await getRawSessionFromRequest(request);
  if (!session) {
    return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  await db.$transaction(async (transaction) => {
    await transaction.topic.deleteMany({ where: { userId: session.user.id } });
    await transaction.studyModule.deleteMany({ where: { userId: session.user.id } });
    await transaction.aiCredentials.deleteMany({ where: { userId: session.user.id } });
    await transaction.learnerProfile.deleteMany({ where: { userId: session.user.id } });
    await transaction.session.deleteMany({ where: { userId: session.user.id } });
    await transaction.account.deleteMany({ where: { userId: session.user.id } });
    await transaction.user.delete({ where: { id: session.user.id } });
  });

  return new Response(null, { status: 204 });
}
