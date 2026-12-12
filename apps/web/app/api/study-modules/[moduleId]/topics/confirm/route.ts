import { topicOutlineSchema, validateTopicOutlineForMode } from "@rumbo/core";
import { db } from "@rumbo/db";
import { z } from "zod";
import { loadAppSettings } from "@/lib/app-settings";
import { getCurrentUser } from "@/lib/current-user";
import { readRequestJson } from "@/lib/request-json";

const moduleIdSchema = z.string().uuid();
const confirmationSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.enum(["full", "quick"]),
    outline: topicOutlineSchema,
  }),
  z.object({
    mode: z.literal("imported"),
    outline: topicOutlineSchema,
    sourceText: z.string().trim().min(1).max(60_000),
    fileName: z.string().trim().min(1).max(200),
  }),
]);

interface RouteContext {
  readonly params: Promise<{ readonly moduleId: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { moduleId } = await context.params;
  if (!moduleIdSchema.safeParse(moduleId).success) {
    return Response.json({ error: "invalid-module-id" }, { status: 400 });
  }

  const body = await readRequestJson(request);
  if (!body.ok)
    return Response.json({ error: "invalid-json" }, { status: 400 });
  const parsed = confirmationSchema.safeParse(body.value);
  if (!parsed.success) {
    return Response.json({ error: "invalid-outline" }, { status: 400 });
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

  const settings = await loadAppSettings();
  if (!settings.ok) {
    return Response.json({ error: "settings-unavailable" }, { status: 500 });
  }
  if (!settings.value.enabledTopicModes.includes(parsed.data.mode)) {
    return Response.json({ error: "topic-mode-disabled" }, { status: 403 });
  }

  const validation = validateTopicOutlineForMode(
    parsed.data.outline,
    parsed.data.mode,
    settings.value,
  );
  if (!validation.ok) {
    return Response.json({ error: validation.error.code }, { status: 400 });
  }
  const created = await db.$transaction(async (transaction) => {
    let position = await transaction.topic.count({
      where: { moduleId, parentId: null },
    });
    let createdCount = 0;
    for (const root of validation.value.topics) {
      const parent = await transaction.topic.create({
        data: {
          moduleId,
          title: root.title,
          description: root.description,
          instructions: root.instructions,
          mode: parsed.data.mode,
          position,
        },
        select: { id: true },
      });
      const children = root.subtopics.map((subtopic, childPosition) => ({
        moduleId,
        parentId: parent.id,
        title: subtopic.title,
        description: subtopic.description,
        instructions: subtopic.instructions,
        mode: parsed.data.mode,
        position: childPosition,
      }));
      await transaction.topic.createMany({ data: children });
      createdCount += children.length + 1;
      position += 1;
    }

    if (parsed.data.mode === "imported") {
      await transaction.syllabusImport.create({
        data: {
          moduleId,
          fileName: parsed.data.fileName,
          extractedText: parsed.data.sourceText,
          structure: validation.value,
          status: "confirmed",
        },
      });
    }
    return createdCount;
  });

  return Response.json({ createdTopics: created }, { status: 201 });
}
