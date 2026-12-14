import { aiProviderSchema, createCredentialService, credentialStatusSchema, type CredentialRecord } from "@rumbo/core";
import { validateProviderKey } from "@rumbo/ai";
import { db } from "@rumbo/db";
import { auth } from "@/lib/auth";

const encryptionKey = process.env.ENCRYPTION_KEY;

function publicCredential(record: CredentialRecord) {
  return { id: record.id, provider: record.provider, last4: record.last4, status: record.status, lastCheckedAt: record.lastCheckedAt };
}

function toCredentialRecord(row: Awaited<ReturnType<typeof db.aiCredentials.findFirst>>): CredentialRecord | null {
  if (!row) return null;
  const provider = aiProviderSchema.safeParse(row.provider);
  const status = credentialStatusSchema.safeParse(row.status);
  if (!provider.success || !status.success) return null;
  return { ...row, provider: provider.data, status: status.data };
}

function createService() {
  if (!encryptionKey) throw new Error("ENCRYPTION_KEY is not configured.");
  return createCredentialService({
    encryptionKey,
    validateKey: validateProviderKey,
    repository: {
      countActiveByUserId: (userId) => db.aiCredentials.count({ where: { userId, status: "active" } }),
      create: async (input) => {
        const row = await db.aiCredentials.create({ data: input });
        const record = toCredentialRecord(row);
        if (!record) throw new Error("Stored credential metadata is invalid.");
        return record;
      },
      listByUserId: async (userId) => (await db.aiCredentials.findMany({ where: { userId }, orderBy: { createdAt: "desc" } })).flatMap((row) => { const record = toCredentialRecord(row); return record ? [record] : []; }),
      findByIdAndUserId: async (id, userId) => toCredentialRecord(await db.aiCredentials.findFirst({ where: { id, userId } })),
      deleteByIdAndUserId: async (id, userId) => (await db.aiCredentials.deleteMany({ where: { id, userId } })).count === 1,
    },
  });
}

async function getSession(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return null;
  if (session.user.status === "suspended") return null;
  return session;
}

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const records = await createService().listForUser(session.user.id);
  return Response.json(records.map(publicCredential));
}

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const result = await createService().addForUser(session.user.id, await request.json());
  if (!result.ok) return Response.json({ error: result.code, message: result.message }, { status: 400 });
  return Response.json(publicCredential(result.value), { status: 201 });
}
