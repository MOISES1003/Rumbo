import { describe, expect, it, vi } from "vitest";
import { createEvaluationService, type EvaluationRepository } from "./evaluations";

const question = { id: "q1", type: "multiple_choice" as const, statement: "2 + 2", expectedAnswer: "4", explanation: "Suma básica.", concept: "aritmética" };
function repository(overrides: Partial<EvaluationRepository> = {}): EvaluationRepository { return { topicBelongsToUser: vi.fn().mockResolvedValue(true), createAttempt: vi.fn().mockImplementation(async (_userId, _topicId, kind, score, passed, passScore, answers, failedConcepts) => ({ id: "attempt-1", userId: "user-1", topicId: "topic-1", kind, score, passed, passScore, answers, failedConcepts, createdAt: new Date() })), markTopicCompleted: vi.fn(), findNextTopic: vi.fn().mockResolvedValue({ id: "topic-2", title: "Siguiente" }), listAttempts: vi.fn().mockResolvedValue([]), listRecentAttempts: vi.fn().mockResolvedValue([]), ...overrides }; }

describe("evaluation service", () => {
  it("grades closed answers and marks a passed topic complete", async () => {
    const repo = repository(); const result = await createEvaluationService(repo).submitForUser("user-1", { topicId: "11111111-1111-4111-8111-111111111111", kind: "quiz", questions: [question], answers: [{ questionId: "q1", response: "4" }] });
    expect(result).toMatchObject({ ok: true, value: { attempt: { score: 100, passed: true }, nextTopic: { id: "topic-2" } } }); expect(repo.markTopicCompleted).toHaveBeenCalledOnce();
  });
  it("returns failed concepts without blocking another branch", async () => {
    const repo = repository(); const result = await createEvaluationService(repo).submitForUser("user-1", { topicId: "11111111-1111-4111-8111-111111111111", kind: "practice", questions: [question], answers: [{ questionId: "q1", response: "5" }] });
    expect(result).toMatchObject({ ok: true, value: { attempt: { score: 0, passed: false, failedConcepts: ["aritmética"] }, nextTopic: null } }); expect(repo.markTopicCompleted).not.toHaveBeenCalled();
  });
  it("records an externally graded attempt only for the topic owner", async () => {
    const repo = repository();
    const result = await createEvaluationService(repo).recordAttemptForUser("user-1", { topicId: "11111111-1111-4111-8111-111111111111", kind: "quiz", score: 80, passed: true, failedConcepts: [] });
    expect(result).toMatchObject({ ok: true, value: { score: 80, passed: true } });
    expect(repo.markTopicCompleted).toHaveBeenCalledOnce();
    const foreign = await createEvaluationService(repository({ topicBelongsToUser: vi.fn().mockResolvedValue(false) })).recordAttemptForUser("user-2", { topicId: "11111111-1111-4111-8111-111111111111", kind: "quiz", score: 80, passed: true });
    expect(foreign).toEqual({ ok: false, error: { code: "TOPIC_NOT_FOUND", message: "Topic was not found." } });
    const invalid = await createEvaluationService(repository()).recordAttemptForUser("user-1", { topicId: "11111111-1111-4111-8111-111111111111", kind: "quiz", score: 140, passed: true });
    expect(invalid).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
  });
  it("isolates attempts by user", async () => {
    const result = await createEvaluationService(repository({ topicBelongsToUser: vi.fn().mockResolvedValue(false) })).submitForUser("user-1", { topicId: "11111111-1111-4111-8111-111111111111", kind: "quiz", questions: [question], answers: [] });
    expect(result).toEqual({ ok: false, error: { code: "TOPIC_NOT_FOUND", message: "Topic was not found." } });
  });
});
