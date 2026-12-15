import { z } from "zod";
import type { Result } from "./result";

export const evaluationKindSchema = z.enum(["practice", "quiz"]);
export const questionTypeSchema = z.enum(["multiple_choice", "true_false", "short_answer"]);
export const evaluationQuestionSchema = z.object({ id: z.string().min(1).max(80), type: questionTypeSchema, statement: z.string().min(1).max(2000), text: z.string().min(1).max(2000).optional(), options: z.array(z.string().min(1).max(500)).max(6).optional(), expectedAnswer: z.string().min(1).max(1000), explanation: z.string().min(1).max(1500), concept: z.string().min(1).max(160) });
export const evaluationAnswerSchema = z.object({ questionId: z.string().min(1).max(80), response: z.string().max(2000) });
export const evaluationInputSchema = z.object({ topicId: z.string().uuid(), kind: evaluationKindSchema, questions: z.array(evaluationQuestionSchema).min(1).max(30), answers: z.array(evaluationAnswerSchema).max(30) });
export type EvaluationInput = z.infer<typeof evaluationInputSchema>;
export interface EvaluationAnswerResult { questionId: string; isCorrect: boolean; score: number; feedback: string; explanation: string; concept: string; }
export interface EvaluationAttemptRecord { id: string; userId: string; topicId: string; kind: "practice" | "quiz"; score: number; passed: boolean; passScore: number; answers: EvaluationAnswerResult[]; failedConcepts: string[]; createdAt: Date; }
export interface EvaluationRepository { topicBelongsToUser(topicId: string, userId: string): Promise<boolean>; createAttempt(userId: string, topicId: string, kind: "practice" | "quiz", score: number, passed: boolean, passScore: number, answers: EvaluationAnswerResult[], failedConcepts: string[]): Promise<EvaluationAttemptRecord>; markTopicCompleted(topicId: string, userId: string): Promise<void>; findNextTopic(topicId: string, userId: string): Promise<{ id: string; title: string } | null>; listAttempts(topicId: string, userId: string): Promise<EvaluationAttemptRecord[]>; listRecentAttempts(userId: string, limit: number): Promise<EvaluationAttemptRecord[]>; }
export type EvaluationErrorCode = "INVALID_INPUT" | "TOPIC_NOT_FOUND" | "STORAGE_ERROR";
export type EvaluationResult<T> = Result<T, EvaluationErrorCode>;

function normalize(value: string): string { return value.trim().toLocaleLowerCase().replace(/\s+/g, " "); }
function grade(question: z.infer<typeof evaluationQuestionSchema>, answer: string | undefined): EvaluationAnswerResult {
  const response = answer ?? ""; const isCorrect = question.type === "short_answer" ? normalize(response).includes(normalize(question.expectedAnswer)) : normalize(response) === normalize(question.expectedAnswer);
  return { questionId: question.id, isCorrect, score: isCorrect ? 1 : 0, feedback: isCorrect ? "Respuesta correcta." : "Revisa este concepto y vuelve a intentarlo.", explanation: question.explanation, concept: question.concept };
}

export function createEvaluationService(repository: EvaluationRepository, passScore = 70) {
  return {
    async submitForUser(userId: string, input: unknown): Promise<EvaluationResult<{ attempt: EvaluationAttemptRecord; nextTopic: { id: string; title: string } | null }>> {
      const parsed = evaluationInputSchema.safeParse(input); if (!parsed.success) return { ok: false, error: { code: "INVALID_INPUT", message: "Evaluation data is invalid." } };
      if (!(await repository.topicBelongsToUser(parsed.data.topicId, userId))) return { ok: false, error: { code: "TOPIC_NOT_FOUND", message: "Topic was not found." } };
      try {
        const answerMap = new Map(parsed.data.answers.map((answer) => [answer.questionId, answer.response])); const results = parsed.data.questions.map((question) => grade(question, answerMap.get(question.id))); const score = Math.round((results.reduce((total, result) => total + result.score, 0) / results.length) * 100); const passed = score >= passScore; const failedConcepts = [...new Set(results.filter((result) => !result.isCorrect).map((result) => result.concept))];
        if (passed) await repository.markTopicCompleted(parsed.data.topicId, userId);
        const attempt = await repository.createAttempt(userId, parsed.data.topicId, parsed.data.kind, score, passed, passScore, results, failedConcepts);
        return { ok: true, value: { attempt, nextTopic: passed ? await repository.findNextTopic(parsed.data.topicId, userId) : null } };
      } catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Evaluation could not be saved." } }; }
    },
    async recentForUser(userId: string, limit = 20): Promise<EvaluationResult<EvaluationAttemptRecord[]>> {
      try { return { ok: true, value: await repository.listRecentAttempts(userId, limit) }; } catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Evaluation history could not be loaded." } }; }
    },
    /**
     * Records an externally graded attempt (MCP/testing): the caller supplies
     * score/passed; ownership and ranges are still validated here.
     */
    async recordAttemptForUser(userId: string, input: unknown): Promise<EvaluationResult<EvaluationAttemptRecord>> {
      const parsed = z.object({ topicId: z.string().uuid(), kind: evaluationKindSchema, score: z.number().min(0).max(100), passed: z.boolean(), passScore: z.number().min(0).max(100).default(70), failedConcepts: z.array(z.string()).default([]) }).safeParse(input);
      if (!parsed.success) return { ok: false, error: { code: "INVALID_INPUT", message: "Evaluation data is invalid." } };
      if (!(await repository.topicBelongsToUser(parsed.data.topicId, userId))) return { ok: false, error: { code: "TOPIC_NOT_FOUND", message: "Topic was not found." } };
      try {
        const attempt = await repository.createAttempt(userId, parsed.data.topicId, parsed.data.kind, parsed.data.score, parsed.data.passed, parsed.data.passScore, [], parsed.data.failedConcepts);
        if (parsed.data.passed) await repository.markTopicCompleted(parsed.data.topicId, userId);
        return { ok: true, value: attempt };
      } catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Evaluation could not be saved." } }; }
    },
    async historyForUser(userId: string, topicId: string): Promise<EvaluationResult<EvaluationAttemptRecord[]>> {
      try { return { ok: true, value: await repository.listAttempts(topicId, userId) }; } catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Evaluation history could not be loaded." } }; }
    },
  };
}
