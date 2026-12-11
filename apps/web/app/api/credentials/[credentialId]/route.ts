import { db } from "@rumbo/db";
import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";

const credentialIdSchema = z.string().uuid();

export async function DELETE(
  _request: Request,
  context: { readonly params: Promise<{ readonly credentialId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { credentialId } = await context.params;
  const parsedId = credentialIdSchema.safeParse(credentialId);
  if (!parsedId.success) {
    return Response.json({ error: "invalid-credential-id" }, { status: 400 });
  }

  const deleted = await db.aICredential.deleteMany({
    where: { id: parsedId.data, userId: user.id },
  });
  if (deleted.count === 0)
    return Response.json({ error: "credential-not-found" }, { status: 404 });

  const remaining = await db.aICredential.count({
    where: { userId: user.id },
  });
  await db.user.update({
    where: { id: user.id },
    data: { aiEnabled: remaining > 0, updatedAt: new Date() },
  });

  return new Response(null, { status: 204 });
}
