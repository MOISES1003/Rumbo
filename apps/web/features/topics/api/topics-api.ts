import type { TopicDraftRecord, TopicMode, TopicProposal, TopicRecord } from "@rumbo/core/client";

export type TopicLevel = "beginner" | "intermediate" | "advanced";

interface ApiErrorBody {
  error?: string;
  message?: string;
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(body?.message ?? body?.error ?? "REQUEST_FAILED");
  }
  return (await response.json()) as T;
}

/** Creates a reviewable topic draft (spec M5): nothing is final until confirm. */
export async function createTopicDraft(input: {
  moduleId: string;
  mode: TopicMode;
  level: TopicLevel;
  sourceText?: string;
  file?: File;
}): Promise<TopicDraftRecord> {
  const body = new FormData();
  body.set("moduleId", input.moduleId);
  body.set("mode", input.mode);
  body.set("level", input.level);
  if (input.sourceText) body.set("sourceText", input.sourceText);
  if (input.file) body.set("file", input.file);
  return parseResponse(await fetch("/api/topic-drafts", { method: "POST", body }));
}

export async function confirmTopicDraft(id: string, proposal: TopicProposal): Promise<TopicRecord[]> {
  return parseResponse(
    await fetch(`/api/topic-drafts/${id}/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(proposal),
    }),
  );
}
