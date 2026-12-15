import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { LessonStage } from "@rumbo/core";
import {
  generateAllLessons,
  regenerateStage,
  submitEvaluation,
  type EvaluationQuestionPayload,
  type GenerateAllResults,
} from "../api/lessons-api";

export const lessonKeys = {
  session: (topicId: string) => ["lesson-session", topicId] as const,
};

/** Dev-only progress diagnostics (spec M6 interim progress via logs). */
function logDev(message: string, extra?: unknown): void {
  if (process.env.NODE_ENV !== "production") {
    if (extra === undefined) console.log(message);
    else console.log(message, extra);
  }
}

/**
 * Study session (spec M6): ONE generate-all load kept in the TanStack cache.
 * Switching stages reads this cache and never refetches; retry is off so a
 * failed generation is never silently re-billed to the AI provider.
 */
export function useStudySession(topicId: string) {
  return useQuery<GenerateAllResults>({
    queryKey: lessonKeys.session(topicId),
    queryFn: async () => {
      logDev(`[Sesión de estudio] inicio: solicitando todas las etapas una sola vez topicId=${topicId}`);
      const results = await generateAllLessons(topicId);
      logDev(
        "[Sesión de estudio] etapas recibidas:",
        Object.fromEntries(Object.entries(results).map(([stage, result]) => [stage, result.ok ? (result.generated ? "generated" : "reused") : result.error.code])),
      );
      return results;
    },
    staleTime: Infinity,
    retry: false,
  });
}

export function useRegenerateStage(topicId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ stage, focus }: { stage: LessonStage; focus?: string[] }) => regenerateStage(topicId, stage, focus),
    onSuccess: (updated, { stage }) => {
      queryClient.setQueryData<GenerateAllResults>(lessonKeys.session(topicId), (prev) =>
        prev ? { ...prev, [stage]: { ok: true, value: updated, generated: true } } : prev,
      );
    },
  });
}

export function useSubmitEvaluation() {
  return useMutation({
    mutationFn: (input: {
      topicId: string;
      kind: "practice" | "quiz";
      questions: EvaluationQuestionPayload[];
      answers: { questionId: string; response: string }[];
    }) => submitEvaluation(input),
  });
}
