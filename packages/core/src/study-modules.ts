import { z } from "zod";
import type { Result } from "./result";

export const moduleIconSchema = z.enum(["book-open", "code", "briefcase", "languages", "calculator", "flask", "palette"]);
export const moduleColorSchema = z.enum(["violet", "blue", "green", "orange", "pink", "slate"]);
export const moduleInputSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional().default(""),
  objective: z.string().trim().max(500).optional().default(""),
  icon: moduleIconSchema,
  color: moduleColorSchema,
});

export type StudyModuleInput = z.infer<typeof moduleInputSchema>;
export interface StudyModuleRecord extends StudyModuleInput {
  id: string;
  userId: string;
  position: number;
  archivedAt: Date | null;
  topicCount: number;
  completedTopicCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/** Next topic suggested by the dashboard "continue" card (spec M8). */
export interface ContinueTopicRecord {
  id: string;
  title: string;
  module: { title: string; color: StudyModuleInput["color"] } | null;
}

export interface StudyModuleRepository {
  findContinueTopic(userId: string): Promise<ContinueTopicRecord | null>;
  countActiveByUserId(userId: string): Promise<number>;
  listByUserId(userId: string, includeArchived: boolean): Promise<StudyModuleRecord[]>;
  findByIdAndUserId(id: string, userId: string): Promise<StudyModuleRecord | null>;
  create(userId: string, input: StudyModuleInput, position: number): Promise<StudyModuleRecord>;
  updateByIdAndUserId(id: string, userId: string, input: StudyModuleInput): Promise<StudyModuleRecord | null>;
  archiveByIdAndUserId(id: string, userId: string): Promise<StudyModuleRecord | null>;
  deleteByIdAndUserId(id: string, userId: string): Promise<boolean>;
  reorderByUserId(userId: string, orderedIds: string[]): Promise<StudyModuleRecord[]>;
}

export type StudyModuleErrorCode = "INVALID_INPUT" | "LIMIT_REACHED" | "NOT_FOUND" | "STORAGE_ERROR";
export type StudyModuleResult<T> = Result<T, StudyModuleErrorCode>;

export function createStudyModuleService(repository: StudyModuleRepository, maxActiveModules = 20) {
  return {
    async listByUserId(userId: string, includeArchived = false): Promise<StudyModuleResult<StudyModuleRecord[]>> {
      try { return { ok: true, value: await repository.listByUserId(userId, includeArchived) }; }
      catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Study modules could not be loaded." } }; }
    },
    async getForUser(userId: string, id: string): Promise<StudyModuleResult<StudyModuleRecord>> {
      try {
        const module = await repository.findByIdAndUserId(id, userId);
        return module ? { ok: true, value: module } : { ok: false, error: { code: "NOT_FOUND", message: "Study module was not found." } };
      } catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Study module could not be loaded." } }; }
    },
    async getContinueTopicForUser(userId: string): Promise<StudyModuleResult<ContinueTopicRecord | null>> {
      try { return { ok: true, value: await repository.findContinueTopic(userId) }; }
      catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Continue topic could not be loaded." } }; }
    },
    async createForUser(userId: string, input: unknown): Promise<StudyModuleResult<StudyModuleRecord>> {
      const parsed = moduleInputSchema.safeParse(input);
      if (!parsed.success) return { ok: false, error: { code: "INVALID_INPUT", message: "Study module data is invalid." } };
      try {
        if (await repository.countActiveByUserId(userId) >= maxActiveModules) return { ok: false, error: { code: "LIMIT_REACHED", message: "The active module limit has been reached." } };
        const modules = await repository.listByUserId(userId, false);
        return { ok: true, value: await repository.create(userId, parsed.data, modules.length) };
      } catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Study module could not be created." } }; }
    },
    async updateForUser(userId: string, id: string, input: unknown): Promise<StudyModuleResult<StudyModuleRecord>> {
      const parsed = moduleInputSchema.safeParse(input);
      if (!parsed.success) return { ok: false, error: { code: "INVALID_INPUT", message: "Study module data is invalid." } };
      try {
        const module = await repository.updateByIdAndUserId(id, userId, parsed.data);
        return module ? { ok: true, value: module } : { ok: false, error: { code: "NOT_FOUND", message: "Study module was not found." } };
      } catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Study module could not be updated." } }; }
    },
    async archiveForUser(userId: string, id: string): Promise<StudyModuleResult<StudyModuleRecord>> {
      try {
        const module = await repository.archiveByIdAndUserId(id, userId);
        return module ? { ok: true, value: module } : { ok: false, error: { code: "NOT_FOUND", message: "Study module was not found." } };
      } catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Study module could not be archived." } }; }
    },
    async deleteForUser(userId: string, id: string): Promise<StudyModuleResult<true>> {
      try {
        const deleted = await repository.deleteByIdAndUserId(id, userId);
        return deleted ? { ok: true, value: true } : { ok: false, error: { code: "NOT_FOUND", message: "Study module was not found." } };
      } catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Study module could not be deleted." } }; }
    },
    async reorderForUser(userId: string, orderedIds: unknown): Promise<StudyModuleResult<StudyModuleRecord[]>> {
      const parsed = z.array(z.string().uuid()).min(1).max(20).safeParse(orderedIds);
      if (!parsed.success) return { ok: false, error: { code: "INVALID_INPUT", message: "Module order is invalid." } };
      try { return { ok: true, value: await repository.reorderByUserId(userId, parsed.data) }; }
      catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Study modules could not be reordered." } }; }
    },
  };
}
