import {
  exercisesContentSchema,
  lessonStageSchema,
  notesContentSchema,
  quizContentSchema,
  readingContentSchema,
  reviewContentSchema,
  type LessonContent,
  type LessonRepository,
  type LessonStage,
  type LessonStageRecord,
  type LessonVersionRecord,
} from "@rumbo/core";
import { db } from "../client";

function contentSchema(stage: LessonStage) {
  return stage === "notes"
    ? notesContentSchema
    : stage === "reading"
      ? readingContentSchema
      : stage === "exercises"
        ? exercisesContentSchema
        : stage === "review"
          ? reviewContentSchema
          : quizContentSchema;
}

type VersionRow = {
  id: string;
  stageId: string;
  version: number;
  content: unknown;
  model: string | null;
  promptVersion: string;
  createdAt: Date;
};

type StageRow = {
  id: string;
  topicId: string;
  stage: string;
  status: string;
  currentVersion: number;
  generationCount: number;
  errorMessage: string | null;
  versions?: VersionRow[];
};

function mapVersion(row: VersionRow | null, stage: LessonStage): LessonVersionRecord | null {
  if (!row) return null;
  const content = contentSchema(stage).safeParse(row.content);
  return content.success ? { ...row, content: content.data as LessonContent } : null;
}

function mapStage(row: StageRow | null): LessonStageRecord | null {
  if (!row) return null;
  const stage = lessonStageSchema.safeParse(row.stage);
  if (!stage.success) return null;
  return {
    id: row.id,
    topicId: row.topicId,
    stage: stage.data,
    status: row.status as LessonStageRecord["status"],
    currentVersion: row.currentVersion,
    generationCount: row.generationCount,
    errorMessage: row.errorMessage,
    latestVersion: mapVersion(row.versions?.[0] ?? null, stage.data),
  };
}

const stageInclude = { versions: { orderBy: { version: "desc" as const }, take: 1 } };

/** Prisma adapter for versioned lesson stages (spec M6). */
export function createLessonRepository(): LessonRepository {
  return {
    topicBelongsToUser: async (topicId, userId) =>
      Boolean(await db.topic.findFirst({ where: { id: topicId, userId, module: { archivedAt: null } }, select: { id: true } })),

    getStage: async (topicId, stage) =>
      mapStage(await db.lessonStage.findUnique({ where: { topicId_stage: { topicId, stage } }, include: stageInclude })),

    markGenerating: async (topicId, stage) =>
      mapStage(
        await db.lessonStage.upsert({
          where: { topicId_stage: { topicId, stage } },
          create: { topicId, stage, status: "generating", generationCount: 1 },
          update: { status: "generating", generationCount: { increment: 1 }, errorMessage: null },
          include: stageInclude,
        }),
      ) as LessonStageRecord,

    saveVersion: async (stageId, content, model, promptVersion) => {
      const row = await db.$transaction(async (transaction) => {
        const stage = await transaction.lessonStage.findUniqueOrThrow({ where: { id: stageId } });
        const version = stage.currentVersion + 1;
        await transaction.lessonVersion.create({
          data: { stageId, version, content: content as object, model, promptVersion },
        });
        return transaction.lessonStage.update({
          where: { id: stageId },
          data: { status: "ready", currentVersion: version, errorMessage: null },
          include: stageInclude,
        });
      });
      return mapStage(row) as LessonStageRecord;
    },

    markError: async (stageId, message) => {
      await db.lessonStage.update({ where: { id: stageId }, data: { status: "error", errorMessage: message.slice(0, 500) } });
    },
  };
}
