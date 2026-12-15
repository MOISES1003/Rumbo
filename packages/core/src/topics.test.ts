import { describe, expect, it, vi } from "vitest";
import { createTopicService, type TopicRepository } from "./topics";

const draft = { id: "11111111-1111-4111-8111-111111111111", userId: "user-1", moduleId: "22222222-2222-4222-8222-222222222222", mode: "full" as const, level: "beginner" as const, sourceText: null, sourceName: null, sourceMime: null, proposal: { title: "TypeScript", level: "beginner" as const, items: [{ title: "Tipos", position: 0 }, { title: "Funciones", position: 1 }, { title: "Práctica", position: 2 }] }, status: "draft" as const, createdAt: new Date(), updatedAt: new Date() };
const repository = (overrides: Partial<TopicRepository> = {}): TopicRepository => ({ findByIdAndUserId: vi.fn().mockResolvedValue(null), findTopicTreeByModuleId: vi.fn().mockResolvedValue([]), moduleBelongsToUser: vi.fn().mockResolvedValue(true), createDraft: vi.fn().mockResolvedValue(draft), findDraftByIdAndUser: vi.fn().mockResolvedValue(draft), updateDraftByIdAndUser: vi.fn().mockResolvedValue(draft), cancelDraftByIdAndUser: vi.fn().mockResolvedValue(true), confirmDraftByIdAndUser: vi.fn().mockResolvedValue([]), ...overrides });

describe("topic creation service", () => {
  it("creates a reviewable draft without confirming topics", async () => {
    const repo = repository();
    const result = await createTopicService(repo).createDraftForUser("user-1", { moduleId: draft.moduleId, mode: "full", title: "TypeScript", level: "beginner", items: ["Tipos", "Funciones", "Práctica"] });
    expect(result.ok).toBe(true);
    expect(repo.createDraft).toHaveBeenCalledOnce();
    expect(repo.confirmDraftByIdAndUser).not.toHaveBeenCalled();
  });

  it("limits quick learning to three lessons", async () => {
    const result = await createTopicService(repository()).createDraftForUser("user-1", { moduleId: draft.moduleId, mode: "quick", title: "CSS", items: ["Uno", "Dos", "Tres", "Cuatro"] });
    expect(result).toEqual({ ok: false, error: { code: "INVALID_INPUT", message: "Topic draft data is invalid." } });
  });

  it("loads the topic tree only for the module owner", async () => {
    const tree = [{ id: "root-1", title: "General", status: "available", position: 0, children: [] }];
    const owned = await createTopicService(repository({ findTopicTreeByModuleId: vi.fn().mockResolvedValue(tree) })).getTopicTreeForUser("user-1", draft.moduleId);
    expect(owned).toEqual({ ok: true, value: tree });
    const foreign = await createTopicService(repository({ moduleBelongsToUser: vi.fn().mockResolvedValue(false) })).getTopicTreeForUser("user-2", draft.moduleId);
    expect(foreign).toEqual({ ok: false, error: { code: "NOT_FOUND", message: "Study module was not found." } });
  });

  it("does not create a draft for another user's module", async () => {
    const result = await createTopicService(repository({ moduleBelongsToUser: vi.fn().mockResolvedValue(false) })).createDraftForUser("user-1", { moduleId: draft.moduleId, mode: "full", title: "Otro", items: ["Uno", "Dos", "Tres"] });
    expect(result).toEqual({ ok: false, error: { code: "NOT_FOUND", message: "Study module was not found." } });
  });
});
