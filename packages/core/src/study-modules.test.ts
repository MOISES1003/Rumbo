import { describe, expect, it, vi } from "vitest";
import { createStudyModuleService, type StudyModuleRepository } from "./study-modules";

const record = { id: "11111111-1111-4111-8111-111111111111", userId: "user-1", title: "TypeScript", description: "", objective: "", icon: "code" as const, color: "blue" as const, position: 0, archivedAt: null, topicCount: 0, completedTopicCount: 0, createdAt: new Date(), updatedAt: new Date() };

function repository(overrides: Partial<StudyModuleRepository> = {}): StudyModuleRepository {
  return { findContinueTopic: vi.fn().mockResolvedValue(null), countActiveByUserId: vi.fn().mockResolvedValue(0), listByUserId: vi.fn().mockResolvedValue([]), findByIdAndUserId: vi.fn().mockResolvedValue(record), create: vi.fn().mockResolvedValue(record), updateByIdAndUserId: vi.fn().mockResolvedValue(record), archiveByIdAndUserId: vi.fn().mockResolvedValue(record), deleteByIdAndUserId: vi.fn().mockResolvedValue(true), reorderByUserId: vi.fn().mockResolvedValue([record]), ...overrides };
}

describe("study module service", () => {
  it("validates input and creates a module for the authenticated user", async () => {
    const repo = repository();
    const result = await createStudyModuleService(repo).createForUser("user-1", { title: "TypeScript", icon: "code", color: "blue" });
    expect(result).toEqual({ ok: true, value: record });
    expect(repo.create).toHaveBeenCalledWith("user-1", { title: "TypeScript", description: "", objective: "", icon: "code", color: "blue" }, 0);
  });

  it("enforces the active module limit", async () => {
    const result = await createStudyModuleService(repository({ countActiveByUserId: vi.fn().mockResolvedValue(20) })).createForUser("user-1", { title: "Another", icon: "code", color: "blue" });
    expect(result).toEqual({ ok: false, error: { code: "LIMIT_REACHED", message: "The active module limit has been reached." } });
  });

  it("returns the continue topic and scoped module reads through the service", async () => {
    const continueTopic = { id: "topic-1", title: "Tipos", module: { title: "TypeScript", color: "blue" as const } };
    const service = createStudyModuleService(repository({ findContinueTopic: vi.fn().mockResolvedValue(continueTopic) }));
    expect(await service.getContinueTopicForUser("user-1")).toEqual({ ok: true, value: continueTopic });
    expect(await service.getForUser("user-2", record.id)).toEqual({ ok: true, value: record });
    const missing = await createStudyModuleService(repository({ findByIdAndUserId: vi.fn().mockResolvedValue(null) })).getForUser("user-1", "missing");
    expect(missing).toEqual({ ok: false, error: { code: "NOT_FOUND", message: "Study module was not found." } });
  });

  it("does not update a module that the repository cannot associate with the user", async () => {
    const result = await createStudyModuleService(repository({ updateByIdAndUserId: vi.fn().mockResolvedValue(null) })).updateForUser("user-1", "module-2", { title: "Other", icon: "code", color: "blue" });
    expect(result).toEqual({ ok: false, error: { code: "NOT_FOUND", message: "Study module was not found." } });
  });
});
