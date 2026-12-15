import type {
  EvaluationAnswerResult,
  EvaluationAttemptRecord,
  EvaluationRepository,
} from "@rumbo/core";
import type { Prisma } from "@prisma/client";
import { db } from "../client";

type AttemptRow = {
  id: string;
  userId: string;
  topicId: string;
  kind: string;
  score: number;
  passed: boolean;
  passScore: number;
  answers: unknown;
  failedConcepts: string[];
  createdAt: Date;
};

function mapAttempt(row: AttemptRow): EvaluationAttemptRecord {
  return {
    ...row,
    kind: row.kind as EvaluationAttemptRecord["kind"],
    answers: row.answers as EvaluationAnswerResult[],
  };
}

/** Prisma adapter for evaluation attempts (spec M7). Every query filters by userId. */
export function createEvaluationRepository(): EvaluationRepository {
  return {
    topicBelongsToUser: async (topicId, userId) =>
      Boolean(await db.topic.findFirst({ where: { id: topicId, userId, module: { archivedAt: null } }, select: { id: true } })),

    createAttempt: async (userId, topicId, kind, score, passed, passScore, answers, failedConcepts) =>
      mapAttempt(
        await db.evaluationAttempt.create({
          data: {
            userId,
            topicId,
            kind,
            score,
            passed,
            passScore,
            answers: answers as unknown as Prisma.InputJsonValue,
            failedConcepts,
          },
        }),
      ),

    markTopicCompleted: async (topicId, userId) => {
      await db.topic.updateMany({ where: { id: topicId, userId }, data: { status: "completed" } });
    },

    findNextTopic: async (topicId, userId) => {
      const current = await db.topic.findFirst({
        where: { id: topicId, userId },
        select: { moduleId: true, parentId: true, position: true },
      });
      if (!current) return null;
      return db.topic.findFirst({
        where: {
          userId,
          moduleId: current.moduleId,
          parentId: current.parentId,
          position: { gt: current.position },
          status: { not: "completed" },
        },
        orderBy: { position: "asc" },
        select: { id: true, title: true },
      });
    },

    listAttempts: async (topicId, userId) =>
      (await db.evaluationAttempt.findMany({ where: { topicId, userId }, orderBy: { createdAt: "desc" } })).map(mapAttempt),

    listRecentAttempts: async (userId, limit) =>
      (await db.evaluationAttempt.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: limit })).map(mapAttempt),
  };
}
