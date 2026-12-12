import { generateTopicOutline, listAIModels } from "@rumbo/ai";
import {
  aiProviderSchema,
  buildLearningContext,
  learnerProfileSchema,
  topicCreationModeSchema,
} from "@rumbo/core";
import { db } from "@rumbo/db";
import { z } from "zod";
import { getUserAIKey } from "@/lib/ai-credential";
import { reserveUserAIGeneration } from "@/lib/ai-generation-rate-limit";
import { loadAppSettings } from "@/lib/app-settings";
import { getCurrentUser } from "@/lib/current-user";
import { readRequestJson } from "@/lib/request-json";
import { extractSyllabusText } from "@/lib/syllabus-file";

const moduleIdSchema = z.string().uuid();
const outlineRequestSchema = z.object({
  mode: topicCreationModeSchema,
  provider: aiProviderSchema,
  modelId: z.string().trim().min(1).max(200),
  title: z.string().trim().min(1).max(120),
  instructions: z.string().trim().max(1500).default(""),
  sourceText: z.string().trim().min(1).max(60_000).optional(),
  fileName: z.string().trim().min(1).max(200).optional(),
});

interface RouteContext {
  readonly params: Promise<{ readonly moduleId: string }>;
}

async function readOutlineInput(request: Request) {
  if (!request.headers.get("content-type")?.includes("multipart/form-data")) {
    const body = await readRequestJson(request);
    if (!body.ok) return { ok: false as const, error: "invalid-json" };
    const parsed = outlineRequestSchema.safeParse(body.value);
    if (!parsed.success) {
      return { ok: false as const, error: "invalid-outline-request" };
    }
    return { ok: true as const, value: parsed.data };
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch (error) {
    if (error instanceof TypeError) {
      return { ok: false as const, error: "invalid-form-data" };
    }
    throw error;
  }

  const file = form.get("file");
  const parsed = outlineRequestSchema.safeParse({
    mode: form.get("mode"),
    provider: form.get("provider"),
    modelId: form.get("modelId"),
    title: form.get("title"),
    instructions: form.get("instructions") ?? "",
    sourceText: form.get("sourceText") || undefined,
    fileName: file instanceof File ? file.name : undefined,
  });
  if (!parsed.success) {
    return { ok: false as const, error: "invalid-outline-request" };
  }

  if (!(file instanceof File)) {
    if (parsed.data.mode === "imported" && !parsed.data.sourceText) {
      return { ok: false as const, error: "source-required" };
    }
    return { ok: true as const, value: parsed.data };
  }
  if (parsed.data.mode !== "imported") {
    return { ok: false as const, error: "file-only-for-imported-mode" };
  }

  return {
    ok: true as const,
    value: { ...parsed.data, file },
  };
}

export async function POST(request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { moduleId } = await context.params;
  if (!moduleIdSchema.safeParse(moduleId).success) {
    return Response.json({ error: "invalid-module-id" }, { status: 400 });
  }

  const input = await readOutlineInput(request);
  if (!input.ok) return Response.json({ error: input.error }, { status: 400 });

  const module = await db.studyModule.findFirst({
    where: { id: moduleId, userId: user.id },
    select: {
      id: true,
      title: true,
      description: true,
      objective: true,
      archivedAt: true,
    },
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
  if (!settings.value.enabledTopicModes.includes(input.value.mode)) {
    return Response.json({ error: "topic-mode-disabled" }, { status: 403 });
  }
  if (!settings.value.enabledAIProviders.includes(input.value.provider)) {
    return Response.json({ error: "provider-disabled" }, { status: 403 });
  }

  let sourceText = input.value.sourceText;
  let fileName = input.value.fileName ?? "Temario proporcionado por el usuario";
  if ("file" in input.value && input.value.file) {
    const extracted = await extractSyllabusText(
      input.value.file,
      settings.value.syllabusFileSizeMb,
    );
    if (!extracted.ok) {
      const status = extracted.error === "file-too-large" ? 413 : 400;
      return Response.json({ error: extracted.error }, { status });
    }
    sourceText = extracted.value;
    fileName = input.value.file.name;
  }
  if (input.value.mode === "imported" && !sourceText) {
    return Response.json({ error: "source-required" }, { status: 400 });
  }

  const profileRecord = await db.learnerProfile.findUnique({
    where: { userId: user.id },
    select: {
      goal: true,
      workContext: true,
      level: true,
      language: true,
      style: true,
      customRules: true,
      practiceExerciseCount: true,
    },
  });
  const profile = learnerProfileSchema.safeParse(profileRecord);
  if (!profile.success) {
    return Response.json({ error: "profile-required" }, { status: 409 });
  }

  const key = await getUserAIKey(user.id, input.value.provider);
  if (!key.ok) {
    const status = key.error === "key-required" ? 409 : 500;
    return Response.json({ error: key.error }, { status });
  }

  const models = await listAIModels(input.value.provider, key.value);
  if (!models.ok) {
    const status = models.error.code === "invalid-key" ? 422 : 503;
    return Response.json({ error: models.error.code }, { status });
  }
  if (!models.value.some((model) => model.id === input.value.modelId)) {
    return Response.json({ error: "model-not-available" }, { status: 400 });
  }

  const reservation = await reserveUserAIGeneration(
    user.id,
    settings.value.generationsPerUserPerHour,
  );
  if (!reservation.ok) {
    const status = reservation.error.code === "limit-reached" ? 429 : 500;
    return Response.json({ error: reservation.error.code }, { status });
  }

  const generated = await generateTopicOutline({
    provider: input.value.provider,
    modelId: input.value.modelId,
    key: key.value,
    mode: input.value.mode,
    title: input.value.title,
    level: profile.data.level,
    language: profile.data.language,
    learningContext: JSON.stringify(
      buildLearningContext({
        profile: profile.data,
        moduleContext: `${module.title}\n${module.description}\n${module.objective}`,
        topicInstructions: input.value.instructions,
      }),
    ),
    instructions: input.value.instructions,
    sourceText,
    subtopicMinimum: settings.value.generatedSubtopics.minimum,
    subtopicMaximum: settings.value.generatedSubtopics.maximum,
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

  return Response.json({
    outline: generated.value,
    ...(input.value.mode === "imported" ? { sourceText, fileName } : {}),
  });
}
