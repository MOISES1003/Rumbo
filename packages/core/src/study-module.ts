import { z } from "zod";
import type { AppSettings } from "./app-settings";
import type { Result } from "./index";

export const moduleIconSchema = z.enum([
  "book",
  "code",
  "network",
  "science",
  "language",
]);

export const moduleColorSchema = z.enum([
  "primary",
  "accent",
  "info",
  "success",
  "warning",
]);

export const studyModuleSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500),
  objective: z.string().trim().max(500),
  icon: moduleIconSchema,
  color: moduleColorSchema,
});

export const topicCreationModeSchema = z.enum(["full", "quick", "imported"]);

export const topicDraftSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500),
  instructions: z.string().trim().max(1500),
});

export const topicRootDraftSchema = topicDraftSchema.extend({
  subtopics: z.array(topicDraftSchema).min(1).max(100),
});

export const topicOutlineSchema = z.object({
  topics: z.array(topicRootDraftSchema).min(1).max(100),
});

export type StudyModuleInput = z.infer<typeof studyModuleSchema>;
export type TopicCreationMode = z.infer<typeof topicCreationModeSchema>;
export type TopicDraft = z.infer<typeof topicDraftSchema>;
export type TopicOutline = z.infer<typeof topicOutlineSchema>;

export type TopicOutlineValidationError =
  | { readonly code: "invalid-outline" }
  | { readonly code: "invalid-full-outline" }
  | { readonly code: "invalid-quick-outline" }
  | { readonly code: "invalid-imported-outline" };

export function validateTopicOutlineForMode(
  input: unknown,
  mode: TopicCreationMode,
  settings: Pick<AppSettings, "generatedSubtopics">,
) {
  const parsed = topicOutlineSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: { code: "invalid-outline" as const },
    };
  }

  const roots = parsed.data.topics;
  const valid =
    mode === "full"
      ? roots.length === 1 &&
        roots[0].subtopics.length >= settings.generatedSubtopics.minimum &&
        roots[0].subtopics.length <= settings.generatedSubtopics.maximum
      : mode === "quick"
        ? roots.length === 1 && roots[0].subtopics.length <= 3
        : roots.every((root) => root.subtopics.length > 0);

  if (!valid) {
    const code =
      mode === "full"
        ? "invalid-full-outline"
        : mode === "quick"
          ? "invalid-quick-outline"
          : "invalid-imported-outline";
    return { ok: false as const, error: { code } };
  }

  return { ok: true as const, value: parsed.data };
}

export interface TopicProgressRecord {
  readonly id: string;
  readonly parentId: string | null;
  readonly status: "pending" | "active" | "completed";
}

export type TopicStartError =
  | { readonly code: "not-study-topic" }
  | { readonly code: "topic-already-started" };

export function startStudyTopic(
  topic: Pick<TopicProgressRecord, "parentId" | "status">,
): Result<{ readonly status: "active" }, TopicStartError> {
  if (topic.parentId === null) {
    return { ok: false, error: { code: "not-study-topic" } };
  }
  if (topic.status !== "pending") {
    return { ok: false, error: { code: "topic-already-started" } };
  }
  return { ok: true, value: { status: "active" } };
}

export function calculateModuleProgress(
  topics: readonly TopicProgressRecord[],
): number {
  const parentIds = new Set(
    topics
      .map((topic) => topic.parentId)
      .filter((parentId): parentId is string => parentId !== null),
  );
  const studyTopics = topics.filter(
    (topic) => topic.parentId !== null && !parentIds.has(topic.id),
  );

  if (studyTopics.length === 0) return 0;

  const completed = studyTopics.filter(
    (topic) => topic.status === "completed",
  ).length;
  return Math.round((completed / studyTopics.length) * 100);
}
