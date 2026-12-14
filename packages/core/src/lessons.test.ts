import { describe, expect, it, vi } from "vitest";
import { createLessonService, type LessonRepository } from "./lessons";

const stage = { id: "stage-1", topicId: "topic-1", stage: "notes" as const, status: "idle" as const, currentVersion: 0, generationCount: 0, errorMessage: null, latestVersion: null };
const notes = { title: "Introducción", keyPoints: ["Punto clave"], sections: [{ heading: "Base", markdown: "Contenido" }], summary: "Resumen" };
function repository(overrides: Partial<LessonRepository> = {}): LessonRepository { return { topicBelongsToUser: vi.fn().mockResolvedValue(true), getStage: vi.fn().mockResolvedValue(stage), markGenerating: vi.fn().mockResolvedValue({ ...stage, status: "generating" }), saveVersion: vi.fn().mockResolvedValue({ ...stage, status: "ready", currentVersion: 1, latestVersion: { id: "version-1", stageId: "stage-1", version: 1, content: notes, model: null, promptVersion: "v1", createdAt: new Date() } }), markError: vi.fn(), ...overrides }; }

describe("lesson lazy generation", () => {
  it("generates and saves the first stage", async () => {
    const repo = repository(); const result = await createLessonService(repo).getOrGenerateForUser("user-1", "topic-1", "notes", async () => ({ content: notes }));
    expect(result).toMatchObject({ ok: true, generated: true, value: { currentVersion: 1 } });
    expect(repo.saveVersion).toHaveBeenCalledOnce();
  });

  it("reuses a ready stage without generating again", async () => {
    const ready = { ...stage, status: "ready" as const, currentVersion: 1, latestVersion: { id: "version-1", stageId: "stage-1", version: 1, content: notes, model: null, promptVersion: "v1", createdAt: new Date() } };
    const generate = vi.fn(); const result = await createLessonService(repository({ getStage: vi.fn().mockResolvedValue(ready) })).getOrGenerateForUser("user-1", "topic-1", "notes", generate);
    expect(result).toMatchObject({ ok: true, generated: false }); expect(generate).not.toHaveBeenCalled();
  });

  it("rejects invalid structured output", async () => {
    const result = await createLessonService(repository()).getOrGenerateForUser("user-1", "topic-1", "notes", async () => ({ content: { invalid: true } }));
    expect(result).toMatchObject({ ok: false, error: { code: "GENERATION_ERROR" } });
  });
});
