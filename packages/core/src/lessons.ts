import { z } from "zod";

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

export interface LessonVersionRecord { id: string; stageId: string; version: number; content: LessonContent; model: string | null; promptVersion: string; createdAt: Date; }
export interface LessonStageRecord { id: string; topicId: string; stage: LessonStage; status: "idle" | "generating" | "ready" | "error" | "cancelled"; currentVersion: number; generationCount: number; errorMessage: string | null; latestVersion: LessonVersionRecord | null; }
export interface LessonRepository { topicBelongsToUser(topicId: string, userId: string): Promise<boolean>; getStage(topicId: string, stage: LessonStage): Promise<LessonStageRecord | null>; markGenerating(topicId: string, stage: LessonStage): Promise<LessonStageRecord>; saveVersion(stageId: string, content: LessonContent, model: string | null, promptVersion: string): Promise<LessonStageRecord>; markError(stageId: string, message: string): Promise<void>; }
export type LessonErrorCode = "INVALID_STAGE" | "TOPIC_NOT_FOUND" | "GENERATION_LIMIT" | "GENERATION_ERROR" | "STORAGE_ERROR";
export type LessonResult<T> = { ok: true; value: T; generated: boolean } | { ok: false; error: { code: LessonErrorCode; message: string } };

export const maxTokensByStage: Record<LessonStage, number> = { notes: 1500, reading: 2500, exercises: 1500, review: 1000, final_quiz: 1500 };

export function lessonContentSchemaForStage(stage: LessonStage): z.ZodType<LessonContent> {
  return contentSchemaForStage(stage) as z.ZodType<LessonContent>;
}

export function createLessonService(repository: LessonRepository) {
  return {
    async getOrGenerateForUser(userId: string, topicId: string, stageInput: unknown, generate: () => Promise<{ content: unknown; model?: string | null; promptVersion?: string }>, force = false): Promise<LessonResult<LessonStageRecord>> {
      const parsedStage = lessonStageSchema.safeParse(stageInput);
      if (!parsedStage.success) return { ok: false, error: { code: "INVALID_STAGE", message: "Lesson stage is invalid." } };
      if (!(await repository.topicBelongsToUser(topicId, userId))) return { ok: false, error: { code: "TOPIC_NOT_FOUND", message: "Topic was not found." } };
      try {
        const existing = await repository.getStage(topicId, parsedStage.data);
        if (!force && existing?.status === "ready" && existing.latestVersion) return { ok: true, value: existing, generated: false };
        if (existing && existing.generationCount >= 3) return { ok: false, error: { code: "GENERATION_LIMIT", message: "The regeneration limit has been reached." } };
        const generating = await repository.markGenerating(topicId, parsedStage.data);
        const generated = await generate();
        const content = contentSchemaForStage(parsedStage.data).parse(generated.content);
        const saved = await repository.saveVersion(generating.id, content, generated.model ?? null, generated.promptVersion ?? "v1");
        return { ok: true, value: saved, generated: true };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Lesson generation failed.";
        const current = await repository.getStage(topicId, parsedStage.data);
        if (current) await repository.markError(current.id, message);
        return { ok: false, error: { code: "GENERATION_ERROR", message: "Lesson generation failed." } };
      }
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
