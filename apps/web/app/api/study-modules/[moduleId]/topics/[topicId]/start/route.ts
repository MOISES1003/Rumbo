import { startStudyTopic } from "@rumbo/core";
import { db } from "@rumbo/db";
import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";

const uuidSchema = z.string().uuid();

interface RouteContext {
  readonly params: Promise<{
    readonly moduleId: string;
    readonly topicId: string;
  }>;
}

export async function POST(_request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { moduleId, topicId } = await context.params;
  if (!uuidSchema.safeParse(moduleId).success) {
    return Response.json({ error: "invalid-module-id" }, { status: 400 });
  }
  if (!uuidSchema.safeParse(topicId).success) {
    return Response.json({ error: "invalid-topic-id" }, { status: 400 });
  }

  const module = await db.studyModule.findFirst({
    where: { id: moduleId, userId: user.id },
    select: { id: true, archivedAt: true },
  });
  if (!module)
    return Response.json({ error: "module-not-found" }, { status: 404 });
  if (module.archivedAt) {
    return Response.json({ error: "module-archived" }, { status: 409 });
  }

  const topic = await db.topic.findFirst({
    where: { id: topicId, moduleId, parentId: { not: null } },
    select: { id: true, parentId: true, status: true },
  });
  if (!topic)
    return Response.json({ error: "topic-not-found" }, { status: 404 });
  const activation = startStudyTopic(topic);
  if (!activation.ok) {
    return Response.json({ error: activation.error.code }, { status: 409 });
  }

  const updated = await db.topic.updateMany({
    where: {
      id: topicId,
      moduleId,
      parentId: { not: null },
      status: "pending",
    },
    data: {
      status: activation.value.status,
      startedAt: new Date(),
      updatedAt: new Date(),
    },
  });
  if (!updated.count) {
    return Response.json({ error: "topic-already-started" }, { status: 409 });
  }
  return Response.json({ ok: true, contentGenerated: false });
}
