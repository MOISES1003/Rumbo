import { moduleColorSchema, moduleIconSchema, type StudyModuleRecord, type StudyModuleRepository } from "@rumbo/core";
import { db } from "@rumbo/db";

type ModuleRow = Awaited<ReturnType<typeof db.studyModule.findFirst>>;

function toRecord(row: ModuleRow, completedTopicCount = 0): StudyModuleRecord | null {
  if (!row) return null;
  const withCounts = row as typeof row & { _count?: { topics: number } };
  const icon = moduleIconSchema.safeParse(row.icon);
  const color = moduleColorSchema.safeParse(row.color);
  if (!icon.success || !color.success) return null;
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    description: row.description ?? "",
    objective: row.objective ?? "",
    icon: icon.data,
    color: color.data,
    position: row.position,
    archivedAt: row.archivedAt,
    topicCount: withCounts._count?.topics ?? 0,
    completedTopicCount,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const includeCounts = {
  _count: { select: { topics: true } },
} as const;

async function withProgress(row: ModuleRow): Promise<StudyModuleRecord | null> {
  const completedTopicCount = row ? await db.topic.count({ where: { moduleId: row.id, status: "completed" } }) : 0;
  return toRecord(row, completedTopicCount);
}

export function createStudyModuleRepository(): StudyModuleRepository {
  return {
    countActiveByUserId: (userId) => db.studyModule.count({ where: { userId, archivedAt: null } }),
    listByUserId: async (userId, includeArchived) => {
      const rows = await db.studyModule.findMany({ where: { userId, ...(includeArchived ? {} : { archivedAt: null }) }, orderBy: { position: "asc" }, include: includeCounts });
      return (await Promise.all(rows.map(withProgress))).filter((row): row is StudyModuleRecord => row !== null);
    },
    findByIdAndUserId: async (id, userId) => withProgress(await db.studyModule.findFirst({ where: { id, userId }, include: includeCounts })),
    create: async (userId, input, position) => withProgress(await db.studyModule.create({ data: { userId, ...input, position }, include: includeCounts })) as Promise<StudyModuleRecord>,
    updateByIdAndUserId: async (id, userId, input) => withProgress(await db.studyModule.updateMany({ where: { id, userId, archivedAt: null }, data: input }).then(async (result) => result.count ? db.studyModule.findFirst({ where: { id, userId }, include: includeCounts }) : null)),
    archiveByIdAndUserId: async (id, userId) => withProgress(await db.studyModule.updateMany({ where: { id, userId, archivedAt: null }, data: { archivedAt: new Date() } }).then(async (result) => result.count ? db.studyModule.findFirst({ where: { id, userId }, include: includeCounts }) : null)),
    deleteByIdAndUserId: async (id, userId) => (await db.studyModule.deleteMany({ where: { id, userId } })).count === 1,
    reorderByUserId: async (userId, orderedIds) => {
      const owned = await db.studyModule.findMany({ where: { userId, archivedAt: null, id: { in: orderedIds } }, select: { id: true } });
      if (owned.length !== orderedIds.length) throw new Error("Some modules do not belong to the user.");
      await db.$transaction(orderedIds.map((id, position) => db.studyModule.update({ where: { id }, data: { position } })));
      const rows = await db.studyModule.findMany({ where: { userId, archivedAt: null }, orderBy: { position: "asc" }, include: includeCounts });
      return (await Promise.all(rows.map(withProgress))).filter((row): row is StudyModuleRecord => row !== null);
    },
  };
}
