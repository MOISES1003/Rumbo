import { z } from "zod";
import type { AppError } from "./result";

export const lessonStageSchema = z.enum(["notes", "reading", "exercises", "review", "final_quiz"]);
export type LessonStage = z.infer<typeof lessonStageSchema>;
export const notesContentSchema = z.object({ title: z.string().min(1).max(200), keyPoints: z.array(z.string().min(1).max(500)).min(1).max(12), sections: z.array(z.object({ heading: z.string().min(1).max(160), markdown: z.string().min(1).max(10_000) })).min(1).max(12), summary: z.string().min(1).max(2000) });
export const readingContentSchema = z.object({ markdown: z.string().min(1).max(30_000), glossary: z.array(z.object({ term: z.string().min(1).max(120), definition: z.string().min(1).max(500) })).max(30), furtherTopics: z.array(z.string().min(1).max(200)).max(12) });
export const exerciseSchema = z.object({ id: z.string().min(1).max(80), type: z.enum(["multiple_choice", "true_false", "short_answer"]), statement: z.string().min(1).max(2000), options: z.array(z.string().min(1).max(500)).max(6).optional(), expectedAnswer: z.string().min(1).max(1000), hint: z.string().max(500).optional(), explanation: z.string().min(1).max(1500), difficulty: z.enum(["easy", "medium", "hard"]), concept: z.string().min(1).max(160) });
export const exercisesContentSchema = z.object({ exercises: z.array(exerciseSchema).min(1).max(20) });
export const reviewContentSchema = z.object({ questions: z.array(z.object({ id: z.string().min(1).max(80), question: z.string().min(1).max(1000), answer: z.string().min(1).max(1000), explanation: z.string().min(1).max(1500) })).min(1).max(20) });
export const quizContentSchema = z.object({ questions: z.array(z.object({ id: z.string().min(1).max(80), type: z.enum(["multiple_choice", "true_false", "short_answer"]), text: z.string().min(1).max(1500), options: z.array(z.string().min(1).max(500)).max(6).optional(), expectedAnswer: z.string().min(1).max(1000), explanation: z.string().min(1).max(1500), concept: z.string().min(1).max(160) })).min(1).max(30) });
export const lessonContentSchema = z.union([notesContentSchema, readingContentSchema, exercisesContentSchema, reviewContentSchema, quizContentSchema]);
export type LessonContent = z.infer<typeof lessonContentSchema>;
export type NotesContent = z.infer<typeof notesContentSchema>;
export type ReadingContent = z.infer<typeof readingContentSchema>;
export type ExercisesContent = z.infer<typeof exercisesContentSchema>;
export type ReviewContent = z.infer<typeof reviewContentSchema>;
export type QuizContent = z.infer<typeof quizContentSchema>;

export interface LessonVersionRecord { id: string; stageId: string; version: number; content: LessonContent; model: string | null; promptVersion: string; createdAt: Date; }
export interface LessonStageRecord { id: string; topicId: string; stage: LessonStage; status: "idle" | "generating" | "ready" | "error" | "cancelled"; currentVersion: number; generationCount: number; errorMessage: string | null; latestVersion: LessonVersionRecord | null; }
export interface LessonRepository { topicBelongsToUser(topicId: string, userId: string): Promise<boolean>; getStage(topicId: string, stage: LessonStage): Promise<LessonStageRecord | null>; markGenerating(topicId: string, stage: LessonStage): Promise<LessonStageRecord>; saveVersion(stageId: string, content: LessonContent, model: string | null, promptVersion: string): Promise<LessonStageRecord>; markError(stageId: string, message: string): Promise<void>; }
export type LessonErrorCode = "INVALID_STAGE" | "TOPIC_NOT_FOUND" | "GENERATION_LIMIT" | "GENERATION_ERROR" | "STORAGE_ERROR";
/** Lesson results add `generated` to the shared Result shape (spec M6 reuse). */
export type LessonResult<T> =
  | { ok: true; value: T; generated: boolean }
  | { ok: false; error: AppError<LessonErrorCode> };

export const maxTokensByStage: Record<LessonStage, number> = { notes: 1500, reading: 2500, exercises: 1500, review: 1000, final_quiz: 1500 };
export const LESSON_STAGES: LessonStage[] = ["notes", "reading", "exercises", "review", "final_quiz"];

export function lessonContentSchemaForStage(stage: LessonStage): z.ZodType<LessonContent> {
  return contentSchemaForStage(stage) as z.ZodType<LessonContent>;
}

export function createLessonService(repository: LessonRepository) {
  async function getOrGenerateForUser(userId: string, topicId: string, stageInput: unknown, generate: () => Promise<{ content: unknown; model?: string | null; promptVersion?: string }>, force = false): Promise<LessonResult<LessonStageRecord>> {
    console.log(`[lessons] getOrGenerate start topicId=${topicId} stage=${String(stageInput)} force=${force}`);
    const parsedStage = lessonStageSchema.safeParse(stageInput);
    if (!parsedStage.success) {
      console.warn(`[lessons] invalid stage topicId=${topicId} stage=${String(stageInput)}`);
      return { ok: false, error: { code: "INVALID_STAGE", message: "Lesson stage is invalid." } };
    }
    if (!(await repository.topicBelongsToUser(topicId, userId))) {
      console.warn(`[lessons] topic not found topicId=${topicId} stage=${parsedStage.data}`);
      return { ok: false, error: { code: "TOPIC_NOT_FOUND", message: "Topic was not found." } };
    }
    try {
      const existing = await repository.getStage(topicId, parsedStage.data);
      if (!force && existing?.status === "ready" && existing.latestVersion) {
        console.log(`[lessons] reuse ready stage=${parsedStage.data} topicId=${topicId} model=${existing.latestVersion.model ?? "unknown"} versionId=${existing.latestVersion.id}${process.env.NODE_ENV !== "production" ? ` content=${JSON.stringify(existing.latestVersion.content)}` : ""}`);
        return { ok: true, value: existing, generated: false };
      }
      if (existing && existing.generationCount >= 3) {
        console.warn(`[lessons] generation limit reached stage=${parsedStage.data} topicId=${topicId} generationCount=${existing.generationCount}`);
        return { ok: false, error: { code: "GENERATION_LIMIT", message: "The regeneration limit has been reached." } };
      }
      const generating = await repository.markGenerating(topicId, parsedStage.data);
      console.log(`[lessons] generating stage=${parsedStage.data} topicId=${topicId} stageId=${generating.id}`);
      const generated = await generate();
      console.log(`[lessons] AI returned stage=${parsedStage.data} topicId=${topicId} model=${generated.model ?? "unknown"} promptVersion=${generated.promptVersion ?? "v1"}${process.env.NODE_ENV !== "production" ? ` content=${JSON.stringify(generated.content)}` : ""}`);
      const content = contentSchemaForStage(parsedStage.data).parse(generated.content);
      if (process.env.NODE_ENV !== "production") console.log(`[lessons] AI content validated stage=${parsedStage.data} topicId=${topicId} content=${JSON.stringify(content)}`);
      const saved = await repository.saveVersion(generating.id, content, generated.model ?? null, generated.promptVersion ?? "v1");
      console.log(`[lessons] saved stage=${parsedStage.data} topicId=${topicId} stageId=${saved.id} versionId=${saved.latestVersion?.id} currentVersion=${saved.currentVersion}`);
      return { ok: true, value: saved, generated: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Lesson generation failed.";
      console.error(`[lessons] generation failed topicId=${topicId} stage=${parsedStage.data} error=${message}`);
      const current = await repository.getStage(topicId, parsedStage.data);
      if (current) await repository.markError(current.id, message);
      return { ok: false, error: { code: "GENERATION_ERROR", message: "Lesson generation failed." } };
    }
  }

  return {
    /** Read-only stage access (e.g. MCP): never generates content. */
    async getStageForUser(userId: string, topicId: string, stageInput: unknown): Promise<LessonResult<LessonStageRecord | null>> {
      const parsedStage = lessonStageSchema.safeParse(stageInput);
      if (!parsedStage.success) {
        return { ok: false, error: { code: "INVALID_STAGE", message: "Lesson stage is invalid." } };
      }
      try {
        if (!(await repository.topicBelongsToUser(topicId, userId))) {
          return { ok: false, error: { code: "TOPIC_NOT_FOUND", message: "Topic was not found." } };
        }
        return { ok: true, value: await repository.getStage(topicId, parsedStage.data), generated: false };
      } catch {
        return { ok: false, error: { code: "STORAGE_ERROR", message: "Lesson stage could not be loaded." } };
      }
    },
    getOrGenerateForUser,
    async getOrGenerateAllForUser(userId: string, topicId: string, generateForStage: (stage: LessonStage) => Promise<{ content: unknown; model?: string | null; promptVersion?: string }>): Promise<Record<LessonStage, LessonResult<LessonStageRecord>>> {
      console.log(`[lessons] getOrGenerateAll start topicId=${topicId} stages=${LESSON_STAGES.join(",")}`);
      const results = {} as Record<LessonStage, LessonResult<LessonStageRecord>>;
      for (const stage of LESSON_STAGES) {
        results[stage] = await getOrGenerateForUser(userId, topicId, stage, () => generateForStage(stage));
      }
      console.log(`[lessons] getOrGenerateAll done topicId=${topicId} summary=${LESSON_STAGES.map((stage) => { const result = results[stage]; return `${stage}:${result.ok ? (result.generated ? "generated" : "reused") : result.error.code}`; }).join(",")}`);
      return results;
    },
  };
}

function contentSchemaForStage(stage: LessonStage) {
  if (stage === "notes") return notesContentSchema;
  if (stage === "reading") return readingContentSchema;
  if (stage === "exercises") return exercisesContentSchema;
  if (stage === "review") return reviewContentSchema;
  return quizContentSchema;
}
