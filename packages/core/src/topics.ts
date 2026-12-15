import { z } from "zod";
import type { Result } from "./result";

export const topicModeSchema = z.enum(["full", "quick", "syllabus"]);
export const topicLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);
export const topicProposalItemSchema = z.object({ title: z.string().trim().min(1).max(200), position: z.number().int().min(0).max(11) });
export const topicProposalSchema = z.object({ title: z.string().trim().min(1).max(160), level: topicLevelSchema.optional(), items: z.array(topicProposalItemSchema).min(1).max(12) });
export const createDraftSchema = z.object({
  moduleId: z.string().uuid(),
  mode: topicModeSchema,
  title: z.string().trim().min(1).max(160),
  level: topicLevelSchema.optional(),
  sourceText: z.string().trim().max(60_000).optional(),
  sourceName: z.string().trim().max(255).optional(),
  sourceMime: z.string().trim().max(100).optional(),
  items: z.array(z.string().trim().min(1).max(200)).min(1).max(12),
});

export type TopicMode = z.infer<typeof topicModeSchema>;
export type TopicProposal = z.infer<typeof topicProposalSchema>;
export type CreateDraftInput = z.infer<typeof createDraftSchema>;
export interface TopicDraftRecord { id: string; userId: string; moduleId: string; mode: TopicMode; level: z.infer<typeof topicLevelSchema> | null; sourceText: string | null; sourceName: string | null; sourceMime: string | null; proposal: TopicProposal; status: "draft" | "confirmed" | "cancelled"; createdAt: Date; updatedAt: Date; }
export interface TopicRecord { id: string; userId: string; moduleId: string; parentId: string | null; title: string; mode: TopicMode; level: z.infer<typeof topicLevelSchema> | null; position: number; status: string; createdAt: Date; updatedAt: Date; }

export interface TopicTreeChild {
  id: string;
  title: string;
  status: string;
  position: number;
  latestAttempt: { score: number; kind: string } | null;
}

export interface TopicTreeNode {
  id: string;
  title: string;
  status: string;
  position: number;
  children: TopicTreeChild[];
}

export interface TopicRepository {
  findByIdAndUserId(topicId: string, userId: string): Promise<TopicRecord | null>;
  findTopicTreeByModuleId(moduleId: string, userId: string): Promise<TopicTreeNode[]>;
  moduleBelongsToUser(moduleId: string, userId: string): Promise<boolean>;
  createDraft(userId: string, input: CreateDraftInput, proposal: TopicProposal): Promise<TopicDraftRecord>;
  findDraftByIdAndUser(draftId: string, userId: string): Promise<TopicDraftRecord | null>;
  updateDraftByIdAndUser(draftId: string, userId: string, proposal: TopicProposal): Promise<TopicDraftRecord | null>;
  cancelDraftByIdAndUser(draftId: string, userId: string): Promise<boolean>;
  confirmDraftByIdAndUser(draftId: string, userId: string, proposal: TopicProposal): Promise<TopicRecord[]>;
}

export type TopicErrorCode = "INVALID_INPUT" | "NOT_FOUND" | "STORAGE_ERROR";
export type TopicResult<T> = Result<T, TopicErrorCode>;

function validateModeCount(mode: TopicMode, count: number): boolean { return mode === "quick" ? count >= 1 && count <= 3 : count >= 3 && count <= 12; }

export function createTopicService(repository: TopicRepository) {
  return {
    async getForUser(userId: string, topicId: string): Promise<TopicResult<TopicRecord>> {
      try {
        const topic = await repository.findByIdAndUserId(topicId, userId);
        return topic ? { ok: true, value: topic } : { ok: false, error: { code: "NOT_FOUND", message: "Topic was not found." } };
      } catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Topic could not be loaded." } }; }
    },
    async getTopicTreeForUser(userId: string, moduleId: string): Promise<TopicResult<TopicTreeNode[]>> {
      try {
        if (!(await repository.moduleBelongsToUser(moduleId, userId))) return { ok: false, error: { code: "NOT_FOUND", message: "Study module was not found." } };
        return { ok: true, value: await repository.findTopicTreeByModuleId(moduleId, userId) };
      } catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Topic tree could not be loaded." } }; }
    },
    async createDraftForUser(userId: string, input: unknown): Promise<TopicResult<TopicDraftRecord>> {
      const parsed = createDraftSchema.safeParse(input);
      if (!parsed.success || !validateModeCount(parsed.success ? parsed.data.mode : "full", parsed.success ? parsed.data.items.length : 0)) return { ok: false, error: { code: "INVALID_INPUT", message: "Topic draft data is invalid." } };
      if (!(await repository.moduleBelongsToUser(parsed.data.moduleId, userId))) return { ok: false, error: { code: "NOT_FOUND", message: "Study module was not found." } };
      const proposal: TopicProposal = { title: parsed.data.title, level: parsed.data.level, items: parsed.data.items.map((title, position) => ({ title, position })) };
      try { return { ok: true, value: await repository.createDraft(userId, parsed.data, proposal) }; }
      catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Topic draft could not be created." } }; }
    },
    async getDraftForUser(userId: string, draftId: string): Promise<TopicResult<TopicDraftRecord>> {
      try { const draft = await repository.findDraftByIdAndUser(draftId, userId); return draft ? { ok: true, value: draft } : { ok: false, error: { code: "NOT_FOUND", message: "Topic draft was not found." } }; }
      catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Topic draft could not be loaded." } }; }
    },
    async updateDraftForUser(userId: string, draftId: string, input: unknown): Promise<TopicResult<TopicDraftRecord>> {
      const parsed = topicProposalSchema.safeParse(input);
      if (!parsed.success) return { ok: false, error: { code: "INVALID_INPUT", message: "Topic proposal is invalid." } };
      try { const draft = await repository.updateDraftByIdAndUser(draftId, userId, parsed.data); return draft ? { ok: true, value: draft } : { ok: false, error: { code: "NOT_FOUND", message: "Topic draft was not found." } }; }
      catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Topic draft could not be updated." } }; }
    },
    async cancelDraftForUser(userId: string, draftId: string): Promise<TopicResult<true>> {
      try { const cancelled = await repository.cancelDraftByIdAndUser(draftId, userId); return cancelled ? { ok: true, value: true } : { ok: false, error: { code: "NOT_FOUND", message: "Topic draft was not found." } }; }
      catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Topic draft could not be cancelled." } }; }
    },
    async confirmDraftForUser(userId: string, draftId: string, input: unknown): Promise<TopicResult<TopicRecord[]>> {
      const parsed = topicProposalSchema.safeParse(input);
      if (!parsed.success) return { ok: false, error: { code: "INVALID_INPUT", message: "Topic proposal is invalid." } };
      try { return { ok: true, value: await repository.confirmDraftByIdAndUser(draftId, userId, parsed.data) }; }
      catch { return { ok: false, error: { code: "STORAGE_ERROR", message: "Topic draft could not be confirmed." } }; }
    },
  };
}
