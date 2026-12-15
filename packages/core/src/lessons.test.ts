import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLessonService, type LessonRepository } from "./lessons";

const stage = { id: "stage-1", topicId: "topic-1", stage: "notes" as const, status: "idle" as const, currentVersion: 0, generationCount: 0, errorMessage: null, latestVersion: null };
const notes = { title: "Introducción", keyPoints: ["Punto clave"], sections: [{ heading: "Base", markdown: "Contenido" }], summary: "Resumen" };
function repository(overrides: Partial<LessonRepository> = {}): LessonRepository { return { topicBelongsToUser: vi.fn().mockResolvedValue(true), getStage: vi.fn().mockResolvedValue(stage), markGenerating: vi.fn().mockResolvedValue({ ...stage, status: "generating" }), saveVersion: vi.fn().mockResolvedValue({ ...stage, status: "ready", currentVersion: 1, latestVersion: { id: "version-1", stageId: "stage-1", version: 1, content: notes, model: null, promptVersion: "v1", createdAt: new Date() } }), markError: vi.fn(), ...overrides }; }

const reading = { markdown: "# Lectura", glossary: [{ term: "Base", definition: "Definición" }], furtherTopics: ["Siguiente paso"] };
const exercises = { exercises: [{ id: "e1", type: "multiple_choice" as const, statement: "¿Pregunta?", options: ["A", "B"], expectedAnswer: "A", explanation: "Porque sí", difficulty: "easy" as const, concept: "Base" }] };
const review = { questions: [{ id: "r1", question: "¿Pregunta de repaso?", answer: "Respuesta", explanation: "Porque sí" }] };
const quiz = { questions: [{ id: "q1", type: "true_false" as const, text: "¿Verdadero?", expectedAnswer: "true", explanation: "Porque sí", concept: "Base" }] };

describe("lesson lazy generation", () => {
  beforeEach(() => { vi.spyOn(console, "log").mockImplementation(() => undefined); vi.spyOn(console, "warn").mockImplementation(() => undefined); vi.spyOn(console, "error").mockImplementation(() => undefined); });
  afterEach(() => { vi.restoreAllMocks(); });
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

  it("logs the content returned by the AI and the validated content", async () => {
    const repo = repository();
    await createLessonService(repo).getOrGenerateForUser("user-1", "topic-1", "notes", async () => ({ content: notes, model: "gemini-test", promptVersion: "v1" }));
    const logged = vi.mocked(console.log).mock.calls.flat().join("\n");
    expect(logged).toContain("[lessons] AI returned stage=notes");
    expect(logged).toContain("model=gemini-test");
    expect(logged).toContain("Introducción");
    expect(logged).toContain("[lessons] AI content validated stage=notes");
    expect(logged).toContain("[lessons] saved stage=notes");
    expect(repo.saveVersion).toHaveBeenCalledWith("stage-1", notes, "gemini-test", "v1");
  });

  it("reads a saved stage without generating (MCP read path)", async () => {
    const repo = repository();
    const result = await createLessonService(repo).getStageForUser("user-1", "topic-1", "notes");
    expect(result).toMatchObject({ ok: true, generated: false, value: { id: "stage-1" } });
    expect(repo.markGenerating).not.toHaveBeenCalled();
    const foreign = await createLessonService(repository({ topicBelongsToUser: vi.fn().mockResolvedValue(false) })).getStageForUser("user-2", "topic-1", "notes");
    expect(foreign).toMatchObject({ ok: false, error: { code: "TOPIC_NOT_FOUND" } });
  });

  it("generates all stages in order in a single call", async () => {
    const contentByStage = { notes, reading, exercises, review, final_quiz: quiz };
    const stageful: LessonRepository = {
      topicBelongsToUser: vi.fn().mockResolvedValue(true),
      getStage: vi.fn(async (_topicId: string, stageName: keyof typeof contentByStage) => ({ ...stage, id: `stage-${stageName}`, stage: stageName, status: "idle" as const, currentVersion: 0, generationCount: 0, errorMessage: null, latestVersion: null })),
      markGenerating: vi.fn(async (_topicId: string, stageName: keyof typeof contentByStage) => ({ ...stage, id: `stage-${stageName}`, stage: stageName, status: "generating" as const, currentVersion: 0, generationCount: 1, errorMessage: null, latestVersion: null })),
      saveVersion: vi.fn(async (stageId: string, content: unknown) => { const name = stageId.replace("stage-", "") as keyof typeof contentByStage; return { ...stage, id: stageId, stage: name, status: "ready" as const, currentVersion: 1, generationCount: 1, errorMessage: null, latestVersion: { id: `version-${name}`, stageId, version: 1, content: content as never, model: null, promptVersion: "v1", createdAt: new Date() } }; }),
      markError: vi.fn(),
    };
    const generateForStage = vi.fn(async (stage: keyof typeof contentByStage) => ({ content: contentByStage[stage] }));
    const results = await createLessonService(stageful).getOrGenerateAllForUser("user-1", "topic-1", generateForStage);
    expect(generateForStage.mock.calls.map(([stage]) => stage)).toEqual(["notes", "reading", "exercises", "review", "final_quiz"]);
    expect(Object.values(results).every((result) => result.ok && result.generated)).toBe(true);
  });
});
