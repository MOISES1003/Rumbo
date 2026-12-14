import { createCredentialService } from "@rumbo/core";
import { db } from "@rumbo/db";
import { auth } from "@/lib/auth";

export async function DELETE(request: Request, context: { params: { id: string } }) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session || session.user.status === "suspended") return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const encryptionKey = process.env.ENCRYPTION_KEY;
  if (!encryptionKey) return Response.json({ error: "SERVER_CONFIGURATION" }, { status: 500 });
  const result = await createCredentialService({
    encryptionKey,
    validateKey: async () => ({ ok: true }),
    repository: {
      countActiveByUserId: async () => 0,
      create: async () => { throw new Error("Not supported"); },
      listByUserId: async () => [],
      findByIdAndUserId: async () => null,
      deleteByIdAndUserId: async (id, userId) => (await db.aiCredentials.deleteMany({ where: { id, userId } })).count === 1,
    },
  }).removeForUser(session.user.id, context.params.id);
  if (!result.ok) return Response.json({ error: result.code }, { status: 404 });
  return new Response(null, { status: 204 });
}
