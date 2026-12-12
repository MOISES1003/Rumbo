import { describe, expect, it, vi } from "vitest";
import {
  getOrGenerateLesson,
  type LessonRecord,
  type LessonRepository,
} from "./lesson";

const content = {
  title: "Fundamentos",
  keyPoints: ["Idea principal"],
  sections: [{ title: "Sección", content: "Contenido" }],
  summary: "Resumen",
};

function repository(
  existing: LessonRecord<unknown> | null = null,
): LessonRepository {
  return {
    findLatestReady: vi.fn().mockResolvedValue(existing),
    nextVersion: vi.fn().mockResolvedValue(2),
    saveReady: vi.fn().mockImplementation(async (input) => ({
      id: "lesson-id",
      topicId: input.topicId,
      stage: input.stage,
      content: input.content,
      status: "ready",
      promptVersion: input.promptVersion,
      model: input.model,
      version: input.version,
    })),
  };
}

describe("getOrGenerateLesson", () => {
  it("reuses the latest ready lesson without calling the generator", async () => {
    const existing = {
      id: "existing",
      topicId: "topic-id",
      stage: "notes" as const,
      content,
      status: "ready" as const,
      promptVersion: "v1",
      model: "test-model",
      version: 1,
    };
    const repo = repository(existing);
    const generate = vi.fn();

    const result = await getOrGenerateLesson(repo, {
      userId: "user-id",
      topicId: "topic-id",
      stage: "notes",
      promptVersion: "v1",
      model: "test-model",
      generate,
    });

    expect(result).toEqual({ ok: true, value: existing });
    expect(generate).not.toHaveBeenCalled();
  });

  it("validates and versions newly generated content", async () => {
    const repo = repository();
    const result = await getOrGenerateLesson(repo, {
      userId: "user-id",
      topicId: "topic-id",
      stage: "notes",
      promptVersion: "v1",
      model: "test-model",
      generate: async () => content,
    });

    expect(result.ok).toBe(true);
    expect(repo.nextVersion).toHaveBeenCalledWith(
      "user-id",
      "topic-id",
      "notes",
    );
    expect(repo.saveReady).toHaveBeenCalledWith(
      expect.objectContaining({ version: 2, content }),
    );
  });

  it("does not persist invalid output or cancelled generation", async () => {
    const repo = repository();
    const invalid = await getOrGenerateLesson(repo, {
      userId: "user-id",
      topicId: "topic-id",
      stage: "notes",
      promptVersion: "v1",
      model: "test-model",
      generate: async () => ({ nope: true }),
    });
    const cancelled = await getOrGenerateLesson(repo, {
      userId: "user-id",
      topicId: "topic-id",
      stage: "notes",
      promptVersion: "v1",
      model: "test-model",
      generate: async () => {
        throw new DOMException("Cancelled", "AbortError");
      },
    });

    expect(invalid).toEqual({ ok: false, error: { code: "invalid-content" } });
    expect(cancelled).toEqual({ ok: false, error: { code: "cancelled" } });
    expect(repo.saveReady).not.toHaveBeenCalled();
  });
});
