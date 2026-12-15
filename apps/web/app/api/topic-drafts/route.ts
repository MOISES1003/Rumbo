import { container } from "@/lib/container";
import { getRawSessionFromRequest } from "@/lib/session";
import { extractSyllabusText, proposalItemsFromText } from "@/lib/syllabus-extraction";
import { buildTopicDraftPromptV1, createAiGateway, createAiLogger, topicDraftProposalSchema } from "@rumbo/ai";
import { decryptSecret } from "@rumbo/core";
import { db } from "@rumbo/db";
import { providerErrorResponse } from "@/lib/ai-error";
import { createGeminiProviders, markModelUnreachable } from "@/lib/ai-models";

export async function POST(request: Request) {
  const session = await getRawSessionFromRequest(request);
  if (!session || session.user.status === "suspended") return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });

  const contentType = request.headers.get("content-type") ?? "";
  let body: { moduleId: string; mode: "full" | "quick" | "syllabus"; title: string; level?: "beginner" | "intermediate" | "advanced"; sourceText?: string; sourceName?: string; sourceMime?: string; items: string[] };

  try {
    let moduleId = "";
    let mode: "full" | "quick" | "syllabus" = "full";
    let level: "beginner" | "intermediate" | "advanced" = "beginner";
    let sourceText = "";
    let sourceName: string | undefined;
    let sourceMime: string | undefined;
    let items: string[] = [];

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      moduleId = String(form.get("moduleId") ?? "").trim();
      mode = String(form.get("mode") ?? "full") as "full" | "quick" | "syllabus";
      level = String(form.get("level") ?? "beginner") as "beginner" | "intermediate" | "advanced";
      const fileValue = form.get("file");
      sourceText = fileValue instanceof File ? await extractSyllabusText(fileValue) : String(form.get("sourceText") ?? "").trim();
      sourceName = fileValue instanceof File ? fileValue.name : undefined;
      sourceMime = fileValue instanceof File ? fileValue.type : undefined;
    } else {
      const json = await request.json() as { moduleId: string; mode: "full" | "quick" | "syllabus"; level?: "beginner" | "intermediate" | "advanced"; sourceText?: string; sourceName?: string; sourceMime?: string; items?: string[] };
      moduleId = json.moduleId;
      mode = json.mode ?? "full";
      level = json.level ?? "beginner";
      sourceText = json.sourceText ?? "";
      sourceName = json.sourceName;
      sourceMime = json.sourceMime;
      items = json.items ?? [];
    }

    if (!moduleId) {
      return Response.json({ error: "MISSING_MODULE_ID" }, { status: 400 });
    }

    // Fetch study module title to use as the main subject/title
    const studyModule = await db.studyModule.findFirst({
      where: { id: moduleId, userId: session.user.id },
    });

    if (!studyModule) {
      return Response.json({ error: "NOT_FOUND", message: "Módulo de estudio no encontrado." }, { status: 404 });
    }

    const moduleTitle = studyModule.title;

    if (mode === "syllabus" && sourceText && (!items || items.length === 0)) {
      items = proposalItemsFromText(sourceText, moduleTitle, mode);
    }

    if (!items || items.length === 0) {
      const credentials = await db.aiCredentials.findMany({ where: { userId: session.user.id, provider: "google", status: "active" } });
      const encryptionKey = process.env.ENCRYPTION_KEY;
      if (!encryptionKey) {
        return Response.json({ error: "CONFIGURATION_ERROR", message: "Falta ENCRYPTION_KEY en el servidor." }, { status: 500 });
      }

      if (credentials.length === 0) {
        return Response.json({ error: "NO_ACTIVE_CREDENTIALS", message: "No tienes ninguna key de Gemini activa configurada para generar el temario automáticamente." }, { status: 400 });
      }

      const profile = await db.learnerProfile.findUnique({ where: { userId: session.user.id } });
      const logger = createAiLogger();
      const startedAt = Date.now();
      logger.info(`topic-draft start mode=${mode} level=${level} moduleChars=${moduleTitle.length} syllabusChars=${sourceText.length}`);
      const gateway = createAiGateway({
        providers: await createGeminiProviders(),
        credentials: {
          listActiveForUser: async () => credentials.map((c) => ({ id: c.id, userId: c.userId, provider: "google" as const, encryptedKey: c.encryptedKey, iv: c.iv, authTag: c.authTag, keyVersion: c.keyVersion })),
        },
        decryptKey: (c) => decryptSecret({ ciphertext: c.encryptedKey, iv: c.iv, authTag: c.authTag, keyVersion: c.keyVersion }, encryptionKey),
      });

      const { system, prompt } = buildTopicDraftPromptV1({
        mode,
        level,
        moduleTitle,
        profileJson: JSON.stringify(profile ?? {}),
        sourceText,
      });
      const generated = await gateway.generateStructured({
        userId: session.user.id,
        requestId: logger.reqId,
        system,
        prompt,
        schema: topicDraftProposalSchema,
        maxTokens: 2048,
      });

      if (!generated.ok) {
        logger.warn(`topic-draft fail code=${generated.error.code} model=${generated.error.model ?? "none"} totalMs=${Date.now() - startedAt}`);
        if (generated.error.code === "MODEL_NOT_FOUND" && generated.error.model) {
          await markModelUnreachable(generated.error.model, generated.error.code).catch(() => undefined);
        }
        return providerErrorResponse(generated.error);
      }

      logger.info(`topic-draft ok items=${generated.value.items.length} totalMs=${Date.now() - startedAt}`);
      items = generated.value.items;
    }

    body = { moduleId, mode, title: moduleTitle, level, sourceText, sourceName, sourceMime, items };
  } catch (error) {
    const code = error instanceof Error ? error.message : "INVALID_FILE";
    return Response.json({ error: code }, { status: 400 });
  }

  const result = await container.topics().createDraftForUser(session.user.id, body);
  return result.ok ? Response.json(result.value, { status: 201 }) : Response.json({ error: result.error.code, message: result.error.message }, { status: result.error.code === "NOT_FOUND" ? 404 : 400 });
}
