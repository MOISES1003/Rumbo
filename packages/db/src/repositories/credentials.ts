import {
  aiProviderSchema,
  credentialStatusSchema,
  type CredentialRecord,
  type CredentialRepository,
} from "@rumbo/core";
import { db } from "../client";

function toCredentialRecord(row: Awaited<ReturnType<typeof db.aiCredentials.findFirst>>): CredentialRecord | null {
  if (!row) return null;
  const provider = aiProviderSchema.safeParse(row.provider);
  const status = credentialStatusSchema.safeParse(row.status);
  if (!provider.success || !status.success) return null;
  return { ...row, provider: provider.data, status: status.data };
}

/** Prisma adapter for the credential vault port (spec M3). Only encrypted metadata is stored here. */
export function createCredentialRepository(): CredentialRepository {
  return {
    countActiveByUserId: (userId) => db.aiCredentials.count({ where: { userId, status: "active" } }),
    create: async (input) => {
      const row = await db.aiCredentials.create({ data: input });
      const record = toCredentialRecord(row);
      if (!record) throw new Error("Stored credential metadata is invalid.");
      return record;
    },
    listByUserId: async (userId) =>
      (await db.aiCredentials.findMany({ where: { userId }, orderBy: { createdAt: "desc" } })).flatMap((row) => {
        const record = toCredentialRecord(row);
        return record ? [record] : [];
      }),
    findByIdAndUserId: async (id, userId) => toCredentialRecord(await db.aiCredentials.findFirst({ where: { id, userId } })),
    deleteByIdAndUserId: async (id, userId) => (await db.aiCredentials.deleteMany({ where: { id, userId } })).count === 1,
  };
}
