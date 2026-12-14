import { createAiGateway, createHttpProviders } from "@rumbo/ai";
import { createLessonService, decryptSecret, lessonContentSchemaForStage, lessonStageSchema } from "@rumbo/core";
import { db } from "@rumbo/db";
import { auth } from "@/lib/auth";
import { createLessonRepository } from "@/lib/lessons";

async function getContext(request: Request, topicId: string) {
  const session = await auth.api.getSession({ headers: request.headers }); if (!session || session.user.status === "suspended") return null;
  const topic = await db.topic.findFirst({ where: { id: topicId, userId: session.user.id }, select: { title: true } }); if (!topic) return null;
  const encryptionKey = process.env.ENCRYPTION_KEY; if (!encryptionKey) throw new Error("ENCRYPTION_KEY is not configured.");
  const credentials = await db.aiCredentials.findMany({ where: { userId: session.user.id, status: "active" } });
  const gateway = createAiGateway({ providers: createHttpProviders(), credentials: { listActiveForUser: async () => credentials.map((credential) => ({ id: credential.id, userId: credential.userId, provider: credential.provider as "google" | "anthropic" | "openai" | "groq" | "openrouter", encryptedKey: credential.encryptedKey, iv: credential.iv, authTag: credential.authTag, keyVersion: credential.keyVersion })) }, decryptKey: (credential) => decryptSecret({ ciphertext: credential.encryptedKey, iv: credential.iv, authTag: credential.authTag, keyVersion: credential.keyVersion }, encryptionKey) });
  return { userId: session.user.id, topic, gateway };
}

async function run(request: Request, context: { params: { topicId: string; stage: string } }, force: boolean) {
  const stage = lessonStageSchema.safeParse(context.params.stage); if (!stage.success) return Response.json({ error: "INVALID_STAGE" }, { status: 400 });
  const contextValue = await getContext(request, context.params.topicId); if (!contextValue) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const profile = await db.learnerProfile.findUnique({ where: { userId: contextValue.userId } });
  const requestBody = force ? await request.json().catch(() => ({})) as { focus?: string[] } : {};
  const result = await createLessonService(createLessonRepository()).getOrGenerateForUser(contextValue.userId, context.params.topicId, stage.data, async () => {
    const focus = requestBody.focus?.length ? ` Enfoca el refuerzo en estos conceptos fallados: ${requestBody.focus.join(", ")}.` : "";
    const generated = await contextValue.gateway.generateStructured({ userId: contextValue.userId, system: `Reglas base: devuelve únicamente JSON válido. Perfil del usuario: ${JSON.stringify(profile?.style ?? {})}.`, prompt: `Genera la etapa ${stage.data} para el tema ${contextValue.topic.title}.${focus}`, schema: lessonContentSchemaForStage(stage.data), maxTokens: { notes: 1500, reading: 2500, exercises: 1500, review: 1000, final_quiz: 1500 }[stage.data] });
    if (!generated.ok) throw new Error(generated.error.message); return { content: generated.value, model: generated.provider, promptVersion: "v1" };
  }, force);
  return result.ok ? Response.json(result.value) : Response.json({ error: result.error.code, message: result.error.message }, { status: result.error.code === "TOPIC_NOT_FOUND" ? 404 : 409 });
}

export async function GET(request: Request, context: { params: { topicId: string; stage: string } }) { return run(request, context, false); }
export async function POST(request: Request, context: { params: { topicId: string; stage: string } }) { return run(request, context, true); }
