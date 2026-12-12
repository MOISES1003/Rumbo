import { generateLessonContent, LESSON_PROMPT_VERSION } from "@rumbo/ai";
import {
  aiProviderSchema,
  exercisesContentSchema,
  type LessonStage,
  learnerProfileSchema,
  lessonContentSchemas,
  lessonStageSchema,
} from "@rumbo/core";
import { db } from "@rumbo/db";
import { z } from "zod";
import { getUserAIKey } from "@/lib/ai-credential";
import { reserveUserAIGeneration } from "@/lib/ai-generation-rate-limit";
import { loadAppSettings } from "@/lib/app-settings";
import { getCurrentUser } from "@/lib/current-user";
import { readRequestJson } from "@/lib/request-json";

const uuidSchema = z.string().uuid();
const requestSchema = z.object({
  provider: z.string(),
  modelId: z.string().trim().min(1).max(200),
  regenerate: z.boolean().default(false),
});

interface RouteContext {
  readonly params: Promise<{
    readonly moduleId: string;
    readonly topicId: string;
    readonly stage: string;
  }>;
}

function publicContent(stage: LessonStage, content: unknown) {
  if (stage !== "exercises" && stage !== "final_quiz") {
    return lessonContentSchemas[stage].parse(content);
  }

  const parsed = exercisesContentSchema.parse(content);
  return {
    exercises: parsed.exercises.map(
      ({ expectedAnswer: _, rubric: __, ...exercise }) => exercise,
    ),
  };
}

export async function POST(request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { moduleId, topicId, stage: rawStage } = await context.params;
  if (
    !uuidSchema.safeParse(moduleId).success ||
    !uuidSchema.safeParse(topicId).success
  ) {
    return Response.json({ error: "invalid-topic-id" }, { status: 400 });
  }
  const stage = lessonStageSchema.safeParse(rawStage);
  if (!stage.success)
    return Response.json({ error: "invalid-stage" }, { status: 400 });

  const body = await readRequestJson(request);
  if (!body.ok)
    return Response.json({ error: "invalid-json" }, { status: 400 });
  const parsedBody = requestSchema.safeParse(body.value);
  if (!parsedBody.success)
    return Response.json(
      { error: "invalid-generation-request" },
      { status: 400 },
    );

  const provider = aiProviderSchema.safeParse(parsedBody.data.provider);
  if (!provider.success)
    return Response.json({ error: "invalid-provider" }, { status: 400 });

  const topic = await db.topic.findFirst({
    where: {
      id: topicId,
      moduleId,
      module: { userId: user.id, archivedAt: null },
      parentId: { not: null },
    },
    include: { parent: true, module: true },
  });
  if (!topic)
    return Response.json({ error: "topic-not-found" }, { status: 404 });

  const settings = await loadAppSettings();
  if (!settings.ok)
    return Response.json({ error: "settings-unavailable" }, { status: 500 });
  if (!settings.value.enabledAIProviders.includes(provider.data)) {
    return Response.json({ error: "provider-disabled" }, { status: 403 });
  }

  const latest = await db.lesson.findFirst({
    where: { topicId, stage: stage.data, status: "ready" },
    orderBy: { version: "desc" },
  });
  if (latest && !parsedBody.data.regenerate) {
    return Response.json({
      lesson: { ...latest, content: publicContent(stage.data, latest.content) },
    });
  }
  if (latest && latest.version > settings.value.stageRegenerationLimit) {
    return Response.json(
      { error: "regeneration-limit-reached" },
      { status: 409 },
    );
  }

  const key = await getUserAIKey(user.id, provider.data);
  if (!key.ok) return Response.json({ error: key.error }, { status: 409 });
  const profileRecord = await db.learnerProfile.findUnique({
    where: { userId: user.id },
  });
  const profile = learnerProfileSchema.safeParse(profileRecord);
  if (!profile.success)
    return Response.json({ error: "profile-required" }, { status: 409 });

  const reservation = await reserveUserAIGeneration(
    user.id,
    settings.value.generationsPerUserPerHour,
  );
  if (!reservation.ok)
    return Response.json({ error: reservation.error.code }, { status: 429 });

  const generated = await generateLessonContent({
    provider: provider.data,
    modelId: parsedBody.data.modelId,
    key: key.value,
    stage: stage.data,
    learnerProfile: JSON.stringify(profile.data),
    moduleContext: JSON.stringify({
      title: topic.module.title,
      description: topic.module.description,
      objective: topic.module.objective,
    }),
    topicInstructions: topic.instructions,
    topicTitle: topic.parent?.title ?? topic.title,
    subtopicTitle: topic.title,
    signal: request.signal,
  });
  if (!generated.ok) {
    const status =
      generated.error.code === "rate-limited"
        ? 429
        : generated.error.code === "invalid-output"
          ? 422
          : 503;
    return Response.json({ error: generated.error.code }, { status });
  }

  const content = lessonContentSchemas[stage.data].safeParse(generated.value);
  if (!content.success)
    return Response.json({ error: "invalid-output" }, { status: 422 });
  const version = (latest?.version ?? 0) + 1;
  const lesson = await db.lesson.create({
    data: {
      topicId,
      stage: stage.data,
      content: content.data,
      status: "ready",
      promptVersion: LESSON_PROMPT_VERSION,
      model: parsedBody.data.modelId,
      version,
    },
  });
  await db.topic.updateMany({
    where: { id: topicId, moduleId, status: "pending" },
    data: { status: "active", startedAt: new Date() },
  });

  return Response.json(
    {
      lesson: { ...lesson, content: publicContent(stage.data, lesson.content) },
    },
    { status: 201 },
  );
}
