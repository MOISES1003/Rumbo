import type {
  EvaluationAttemptRecord,
  LessonResult,
  LessonStage,
  LessonStageRecord,
} from "@rumbo/core";

export type GenerateAllResults = Record<LessonStage, LessonResult<LessonStageRecord>>;

interface ApiErrorBody {
  error?: string;
  message?: string;
}

async function errorMessage(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
  return body?.message ?? body?.error ?? "REQUEST_FAILED";
}

/** Single study-session load (spec M6): generates or reuses the 5 stages server-side. */
export async function generateAllLessons(topicId: string): Promise<GenerateAllResults> {
  const response = await fetch(`/api/topics/${topicId}/lessons/generate-all`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  if (!response.ok) throw new Error(await errorMessage(response));
  const data = (await response.json()) as { ok: boolean; results: GenerateAllResults };
  if (!data.ok) throw new Error("REQUEST_FAILED");
  return data.results;
}

export async function regenerateStage(
  topicId: string,
  stage: LessonStage,
  focus?: string[],
): Promise<LessonStageRecord> {
  const response = await fetch(`/api/topics/${topicId}/lessons/${stage}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ focus }),
  });
  if (!response.ok) throw new Error(await errorMessage(response));
  return (await response.json()) as LessonStageRecord;
}

export interface EvaluationQuestionPayload {
  id: string;
  type: "multiple_choice" | "true_false" | "short_answer";
  statement: string;
  text?: string;
  options?: string[];
  expectedAnswer: string;
  explanation: string;
  concept: string;
}

export interface EvaluationSubmission {
  attempt: EvaluationAttemptRecord;
  nextTopic: { id: string; title: string } | null;
}

/** Submits practice/quiz answers for server grading (spec M7). */
export async function submitEvaluation(input: {
  topicId: string;
  kind: "practice" | "quiz";
  questions: EvaluationQuestionPayload[];
  answers: { questionId: string; response: string }[];
}): Promise<EvaluationSubmission> {
  const response = await fetch("/api/evaluations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(await errorMessage(response));
  return (await response.json()) as EvaluationSubmission;
}
