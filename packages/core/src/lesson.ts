import { z } from "zod";
import type { Result } from "./index";

export const lessonStageSchema = z.enum([
  "notes",
  "reading",
  "exercises",
  "review",
  "final_quiz",
]);

export const notesContentSchema = z.object({
  title: z.string().trim().min(1).max(200),
  keyPoints: z.array(z.string().trim().min(1).max(500)).min(1).max(30),
  sections: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        content: z.string().trim().min(1).max(10_000),
      }),
    )
    .min(1)
    .max(30),
  summary: z.string().trim().min(1).max(2_000),
});

export const readingContentSchema = z.object({
  markdown: z.string().trim().min(1).max(30_000),
  glossary: z
    .array(
      z.object({
        term: z.string().trim().min(1).max(200),
        definition: z.string().trim().min(1).max(1_000),
      }),
    )
    .max(50),
  furtherTopics: z.array(z.string().trim().min(1).max(200)).max(30),
});

const answerSchema = z.object({
  id: z.string().trim().min(1).max(100),
  type: z.enum(["short_answer", "multiple_choice", "true_false"]),
  statement: z.string().trim().min(1).max(2_000),
  options: z.array(z.string().trim().min(1).max(500)).max(10).optional(),
  expectedAnswer: z.string().trim().min(1).max(2_000),
  rubric: z.string().trim().max(2_000).optional(),
  hint: z.string().trim().max(1_000),
  explanation: z.string().trim().min(1).max(2_000),
  difficulty: z.enum(["easy", "medium", "hard"]),
  concept: z.string().trim().min(1).max(200),
});

export const exercisesContentSchema = z.object({
  exercises: z.array(answerSchema).min(1).max(20),
});

export const reviewContentSchema = z.object({
  questions: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(100),
        question: z.string().trim().min(1).max(2_000),
        answer: z.string().trim().min(1).max(2_000),
        explanation: z.string().trim().min(1).max(2_000),
      }),
    )
    .min(1)
    .max(20),
});

export const lessonContentSchemas = {
  notes: notesContentSchema,
  reading: readingContentSchema,
  exercises: exercisesContentSchema,
  review: reviewContentSchema,
  final_quiz: exercisesContentSchema,
} as const;

export type LessonStage = z.infer<typeof lessonStageSchema>;
export type LessonContent = {
  [Stage in LessonStage]: z.infer<(typeof lessonContentSchemas)[Stage]>;
};

export interface LessonRecord<Content = unknown> {
  readonly id: string;
  readonly topicId: string;
  readonly stage: LessonStage;
  readonly content: Content;
  readonly status: "generating" | "ready" | "failed" | "cancelled";
  readonly promptVersion: string;
  readonly model: string;
  readonly version: number;
}

export interface LessonRepository {
  findLatestReady<T>(
    userId: string,
    topicId: string,
    stage: LessonStage,
  ): Promise<LessonRecord<T> | null>;
  nextVersion(
    userId: string,
    topicId: string,
    stage: LessonStage,
  ): Promise<number>;
  saveReady<T>(input: {
    userId: string;
    topicId: string;
    stage: LessonStage;
    content: T;
    promptVersion: string;
    model: string;
    version: number;
  }): Promise<LessonRecord<T>>;
}

export type LessonGenerationError =
  | { readonly code: "invalid-content" }
  | { readonly code: "generation-failed" }
  | { readonly code: "cancelled" };

export async function getOrGenerateLesson<Stage extends LessonStage>(
  repository: LessonRepository,
  input: {
    readonly userId: string;
    readonly topicId: string;
    readonly stage: Stage;
    readonly promptVersion: string;
    readonly model: string;
    readonly generate: () => Promise<unknown>;
  },
): Promise<Result<LessonRecord<LessonContent[Stage]>, LessonGenerationError>> {
  const existing = await repository.findLatestReady<LessonContent[Stage]>(
    input.userId,
    input.topicId,
    input.stage,
  );
  if (existing) return { ok: true, value: existing };

  let generated: unknown;
  try {
    generated = await input.generate();
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return { ok: false, error: { code: "cancelled" } };
    }
    return { ok: false, error: { code: "generation-failed" } };
  }

  const parsed = lessonContentSchemas[input.stage].safeParse(generated);
  if (!parsed.success) return { ok: false, error: { code: "invalid-content" } };

  const saved = await repository.saveReady({
    userId: input.userId,
    topicId: input.topicId,
    stage: input.stage,
    content: parsed.data,
    promptVersion: input.promptVersion,
    model: input.model,
    version: await repository.nextVersion(
      input.userId,
      input.topicId,
      input.stage,
    ),
  });
  return { ok: true, value: saved as LessonRecord<LessonContent[Stage]> };
}
