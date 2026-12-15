import {
  moduleColorSchema,
  moduleIconSchema,
  type StudyModuleRecord,
  type StudyModuleRepository,
} from "@rumbo/core";
import { db } from "../client";

type ModuleRow = Awaited<ReturnType<typeof db.studyModule.findFirst>>;

const includeCounts = {
  _count: { select: { topics: true } },
} as const;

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

/** Single-row progress lookup (one count query for one module). */
async function withProgress(row: ModuleRow): Promise<StudyModuleRecord | null> {
  const completedTopicCount = row ? await db.topic.count({ where: { moduleId: row.id, status: "completed" } }) : 0;
  return toRecord(row, completedTopicCount);
}

/**
 * Completed-topic counts for many modules in ONE grouped query.
 * Replaces the previous per-module count (N+1) in list/reorder.
 */
async function completedCountByModuleId(moduleIds: string[]): Promise<Map<string, number>> {
  if (moduleIds.length === 0) return new Map();
  const grouped = await db.topic.groupBy({
    by: ["moduleId"],
    where: { moduleId: { in: moduleIds }, status: "completed" },
    _count: { _all: true },
  });
  return new Map(grouped.map((row) => [row.moduleId as string, row._count._all]));
}

async function listRows(userId: string, includeArchived: boolean): Promise<StudyModuleRecord[]> {
  const rows = await db.studyModule.findMany({
    where: { userId, ...(includeArchived ? {} : { archivedAt: null }) },
    orderBy: { position: "asc" },
    include: includeCounts,
  });
  const completed = await completedCountByModuleId(rows.map((row) => row.id));
  return rows.flatMap((row) => {
    const record = toRecord(row, completed.get(row.id) ?? 0);
    return record ? [record] : [];
  });
}

/**
 * Prisma adapter (driven port) for study modules. Lives in @rumbo/db so the
 * web app never touches Prisma for this module (PROJECT_SPEC §11 layers).
 */
export function createStudyModuleRepository(): StudyModuleRepository {
  return {
    findContinueTopic: async (userId) => {
      // Priority per spec M8: in-progress subtopic first, then next available.
      const where = { userId, parentId: { not: null }, module: { archivedAt: null } };
      const select = { id: true, title: true, module: { select: { title: true, color: true } } } as const;
      const row =
        (await db.topic.findFirst({ where: { ...where, status: "in_progress" }, orderBy: { position: "asc" }, select })) ??
        (await db.topic.findFirst({ where: { ...where, status: "available" }, orderBy: { position: "asc" }, select }));
      if (!row) return null;
      const color = row.module ? moduleColorSchema.safeParse(row.module.color) : null;
      return {
        id: row.id,
        title: row.title,
        module: row.module && color?.success ? { title: row.module.title, color: color.data } : null,
      };
    },
    countActiveByUserId: (userId) => db.studyModule.count({ where: { userId, archivedAt: null } }),
    listByUserId: (userId, includeArchived) => listRows(userId, includeArchived),
    findByIdAndUserId: async (id, userId) => withProgress(await db.studyModule.findFirst({ where: { id, userId }, include: includeCounts })),
    create: async (userId, input, position) => withProgress(await db.studyModule.create({ data: { userId, ...input, position }, include: includeCounts })) as Promise<StudyModuleRecord>,
    updateByIdAndUserId: async (id, userId, input) => withProgress(await db.studyModule.updateMany({ where: { id, userId, archivedAt: null }, data: input }).then(async (result) => result.count ? db.studyModule.findFirst({ where: { id, userId }, include: includeCounts }) : null)),
    archiveByIdAndUserId: async (id, userId) => withProgress(await db.studyModule.updateMany({ where: { id, userId, archivedAt: null }, data: { archivedAt: new Date() } }).then(async (result) => result.count ? db.studyModule.findFirst({ where: { id, userId }, include: includeCounts }) : null)),
    deleteByIdAndUserId: async (id, userId) => (await db.studyModule.deleteMany({ where: { id, userId } })).count === 1,
    reorderByUserId: async (userId, orderedIds) => {
      const owned = await db.studyModule.findMany({ where: { userId, archivedAt: null, id: { in: orderedIds } }, select: { id: true } });
      if (owned.length !== orderedIds.length) throw new Error("Some modules do not belong to the user.");
      await db.$transaction(orderedIds.map((id, position) => db.studyModule.update({ where: { id }, data: { position } })));
      return listRows(userId, false);
    },
  };
}
