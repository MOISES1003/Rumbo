import { buildLessonPromptV1, createAiGateway, type GatewayResult } from "@rumbo/ai";
import {
  decryptSecret,
  lessonContentSchemaForStage,
  lessonStageSchema,
  maxTokensByStage,
  type LessonContent,
  type LessonResult,
  type LessonStage,
  type LessonStageRecord,
} from "@rumbo/core";
import { db } from "@rumbo/db";
import { createGeminiProviders } from "@/lib/ai-models";
import { container } from "@/lib/container";
import { getRawSessionFromRequest } from "@/lib/session";

// Prompts live versioned in @rumbo/ai (packages/ai/prompts/lessons/v1);
// here we only log call metadata.

interface LessonGenerationContext {
  userId: string;
  topicTitle: string;
  moduleTitle: string | null;
  profileJson: string;
  language: string;
  gateway: ReturnType<typeof createAiGateway>;
}

type ContextResult =
  | { ok: true; context: LessonGenerationContext }
  | { ok: false; status: number; body: { error: string; message: string } };

async function buildContext(request: Request, topicId: string): Promise<ContextResult> {
  const session = await getRawSessionFromRequest(request);
  if (!session || session.user.status === "suspended") {
    return { ok: false, status: 401, body: { error: "UNAUTHENTICATED", message: "Debes iniciar sesión." } };
  }

  const topic = await db.topic.findFirst({
    where: { id: topicId, userId: session.user.id },
    select: { title: true, module: { select: { title: true } } },
  });
  if (!topic) {
    return { ok: false, status: 404, body: { error: "NOT_FOUND", message: "El tema no existe o no te pertenece." } };
  }

  const encryptionKey = process.env.ENCRYPTION_KEY;
  if (!encryptionKey) {
    return { ok: false, status: 500, body: { error: "CONFIGURATION_ERROR", message: "Falta ENCRYPTION_KEY en el servidor." } };
  }

  const credentials = await db.aiCredentials.findMany({
    where: { userId: session.user.id, provider: "google", status: "active" },
  });
  if (credentials.length === 0) {
    return { ok: false, status: 400, body: { error: "NO_ACTIVE_CREDENTIALS", message: "No tienes ninguna key de Gemini activa configurada para generar contenido." } };
  }

  const profile = await db.learnerProfile.findUnique({ where: { userId: session.user.id } });

  const gateway = createAiGateway({
    providers: await createGeminiProviders(),
    credentials: {
      listActiveForUser: async () =>
        credentials.map((credential) => ({
          id: credential.id,
          userId: credential.userId,
          provider: "google" as const,
          encryptedKey: credential.encryptedKey,
          iv: credential.iv,
          authTag: credential.authTag,
          keyVersion: credential.keyVersion,
        })),
    },
    decryptKey: (credential) =>
      decryptSecret(
        { ciphertext: credential.encryptedKey, iv: credential.iv, authTag: credential.authTag, keyVersion: credential.keyVersion },
        encryptionKey,
      ),
  });

  return {
    ok: true,
    context: {
      userId: session.user.id,
      topicTitle: topic.title,
      moduleTitle: topic.module?.title ?? null,
      profileJson: JSON.stringify(profile ?? {}),
      language: profile?.language ?? "es",
      gateway,
    },
  };
}

async function generateStageContent(context: LessonGenerationContext, stage: LessonStage, focus?: string[]) {
  const { system, prompt, promptVersion } = buildLessonPromptV1({
    stage,
    topicTitle: context.topicTitle,
    moduleTitle: context.moduleTitle,
    profileJson: context.profileJson,
    language: context.language,
    focus,
  });

  console.log(`[lessons] calling AI stage=${stage} promptVersion=v1 maxTokens=${maxTokensByStage[stage]}`);
  const startedAt = Date.now();
  const generated: GatewayResult<LessonContent> = await context.gateway.generateStructured({
    userId: context.userId,
    system,
    prompt,
    schema: lessonContentSchemaForStage(stage),
    maxTokens: maxTokensByStage[stage],
  });
  const elapsedMs = Date.now() - startedAt;

  if (!generated.ok) {
    console.warn(`[lessons] AI call failed stage=${stage} code=${generated.error.code} model=${generated.error.model ?? "none"} elapsedMs=${elapsedMs} message=${generated.error.message}`);
    throw new Error(generated.error.message);
  }

  // `generated.model` is the concrete model that answered this stage (it may
  // differ per stage when a fallback had to step in); core persists and logs it.
  console.log(`[lessons] AI call ok stage=${stage} provider=${generated.provider} model=${generated.model ?? "unknown"} credentialId=${generated.credentialId} elapsedMs=${elapsedMs}`);
  return { content: generated.value, model: generated.model, promptVersion };
}

function statusForLessonError(code: string): number {
  if (code === "TOPIC_NOT_FOUND") return 404;
  if (code === "INVALID_STAGE") return 400;
  if (code === "GENERATION_ERROR") return 502;
  return 409;
}

export async function runLessonStage(
  request: Request,
  topicId: string,
  stageInput: unknown,
  options: { force: boolean; focus?: string[] },
): Promise<{ status: number; body: LessonStageRecord | { error: string; message: string } }> {
  const stage = lessonStageSchema.safeParse(stageInput);
  if (!stage.success) {
    console.warn(`[lessons] endpoint rejected invalid stage topicId=${topicId} stage=${String(stageInput)}`);
    return { status: 400, body: { error: "INVALID_STAGE", message: "La etapa de la lección no es válida." } };
  }

  const contextResult = await buildContext(request, topicId);
  if (!contextResult.ok) return { status: contextResult.status, body: contextResult.body };

  console.log(`[lessons] endpoint single stage=${stage.data} topicId=${topicId} force=${options.force} focus=${JSON.stringify(options.focus ?? [])}`);
  const result = await container.lessons().getOrGenerateForUser(
    contextResult.context.userId,
    topicId,
    stage.data,
    () => generateStageContent(contextResult.context, stage.data, options.focus),
    options.force,
  );
  return lessonResultToResponse(result);
}

export async function runAllLessonStages(
  request: Request,
  topicId: string,
): Promise<{ status: number; body: { ok: true; results: Record<LessonStage, LessonResult<LessonStageRecord>> } | { error: string; message: string } }> {
  const contextResult = await buildContext(request, topicId);
  if (!contextResult.ok) return { status: contextResult.status, body: contextResult.body };

  console.log(`[lessons] endpoint generate-all topicId=${topicId} topic="${contextResult.context.topicTitle}"`);
  const results = await container.lessons().getOrGenerateAllForUser(
    contextResult.context.userId,
    topicId,
    (stage) => generateStageContent(contextResult.context, stage),
  );
  console.log(`[lessons] endpoint generate-all done topicId=${topicId} stages=${Object.keys(results).join(",")}`);
  return { status: 200, body: { ok: true, results } };
}

function lessonResultToResponse(result: LessonResult<LessonStageRecord>): { status: number; body: LessonStageRecord | { error: string; message: string } } {
  if (result.ok) return { status: 200, body: result.value };
  return { status: statusForLessonError(result.error.code), body: { error: result.error.code, message: result.error.message } };
}
