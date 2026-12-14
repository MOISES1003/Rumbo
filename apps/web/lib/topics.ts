import { type TopicDraftRecord, type TopicRecord, type TopicRepository } from "@rumbo/core";
import { topicLevelSchema, topicModeSchema, topicProposalSchema } from "@rumbo/core";
import { db } from "@rumbo/db";
import type { Prisma } from "@rumbo/db";

function mapDraft(row: { id: string; userId: string; moduleId: string; mode: string; level: string | null; sourceText: string | null; sourceName: string | null; sourceMime: string | null; proposal: unknown; status: string; createdAt: Date; updatedAt: Date } | null): TopicDraftRecord | null {
  if (!row) return null;
  const mode = topicModeSchema.safeParse(row.mode); const level = row.level ? topicLevelSchema.safeParse(row.level) : { success: true as const, data: undefined };
  const proposal = topicProposalSchema.safeParse(row.proposal); if (!mode.success || !level.success || !proposal.success) return null;
  return { ...row, mode: mode.data, level: level.data ?? null, proposal: proposal.data, status: row.status as TopicDraftRecord["status"] };
}

function mapTopic(row: { id: string; userId: string; moduleId: string | null; parentId: string | null; title: string; mode: string; level: string | null; position: number; status: string; createdAt: Date; updatedAt: Date }): TopicRecord {
  return { ...row, moduleId: row.moduleId as string, mode: topicModeSchema.parse(row.mode), level: row.level ? topicLevelSchema.parse(row.level) : null };
}

export function createTopicRepository(): TopicRepository {
  return {
    moduleBelongsToUser: async (moduleId, userId) => Boolean(await db.studyModule.findFirst({ where: { id: moduleId, userId, archivedAt: null }, select: { id: true } })),
    createDraft: async (userId, input, proposal) => mapDraft(await db.topicDraft.create({ data: { userId, moduleId: input.moduleId, mode: input.mode, level: input.level, sourceText: input.sourceText, sourceName: input.sourceName, sourceMime: input.sourceMime, proposal: proposal as unknown as Prisma.InputJsonValue }, })) as TopicDraftRecord,
    findDraftByIdAndUser: async (draftId, userId) => mapDraft(await db.topicDraft.findFirst({ where: { id: draftId, userId, status: "draft" } })),
    updateDraftByIdAndUser: async (draftId, userId, proposal) => mapDraft(await db.topicDraft.updateMany({ where: { id: draftId, userId, status: "draft" }, data: { proposal: proposal as unknown as Prisma.InputJsonValue } }).then(async (result) => result.count ? db.topicDraft.findFirst({ where: { id: draftId, userId } }) : null)),
    cancelDraftByIdAndUser: async (draftId, userId) => (await db.topicDraft.updateMany({ where: { id: draftId, userId, status: "draft" }, data: { status: "cancelled" } })).count === 1,
    confirmDraftByIdAndUser: async (draftId, userId, proposal) => {
      const draft = await db.topicDraft.findFirst({ where: { id: draftId, userId, status: "draft" } });
      if (!draft) throw new Error("Draft not found.");
      const topics = await db.$transaction(async (transaction) => {
        const root = await transaction.topic.create({ data: { userId, moduleId: draft.moduleId, title: proposal.title, mode: draft.mode, level: proposal.level, position: 0, status: "available" } });
        await transaction.topic.createMany({ data: proposal.items.map((item) => ({ userId, moduleId: draft.moduleId, parentId: root.id, title: item.title, mode: draft.mode, level: proposal.level, position: item.position, status: "available" })) });
        await transaction.topicDraft.update({ where: { id: draftId }, data: { proposal: proposal as unknown as Prisma.InputJsonValue, status: "confirmed" } });
        return transaction.topic.findMany({ where: { id: root.id } });
      });
      return topics.map(mapTopic);
    },
  };
}
