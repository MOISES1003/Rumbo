import { z } from "zod";
import type { Result } from "./result";

export const globalSettingsSchema = z.object({
  passScore: z.number().int().min(50).max(100),
  examQuestionCount: z.number().int().min(5).max(20),
  retriesPerStage: z.number().int().min(0).max(10),
  generationsPerHour: z.number().int().min(5).max(200),
  activeModulesLimit: z.number().int().min(1).max(100),
  aiKeysLimit: z.number().int().min(1).max(5),
  maxFileSizeMb: z.number().int().min(1).max(10),
  minSubtopics: z.number().int().min(1).max(30),
  maxSubtopics: z.number().int().min(1).max(30),
  maintenanceMode: z.boolean(),
  globalAnnouncement: z.string().max(280),
});

export type GlobalSettings = z.infer<typeof globalSettingsSchema>;

export const defaultGlobalSettings: GlobalSettings = {
  passScore: 70,
  examQuestionCount: 10,
  retriesPerStage: 3,
  generationsPerHour: 30,
  activeModulesLimit: 20,
  aiKeysLimit: 3,
  maxFileSizeMb: 5,
  minSubtopics: 3,
  maxSubtopics: 12,
  maintenanceMode: false,
  globalAnnouncement: "",
};

export type SettingsErrorCode = "INVALID_SETTINGS" | "SETTINGS_STORAGE_ERROR";

export type SettingsResult<T> = Result<T, SettingsErrorCode>;

export interface SettingsRepository {
  get(key: string): Promise<unknown | null>;
  getAll(): Promise<Record<string, unknown>>;
  set(key: string, value: unknown, adminId: string): Promise<void>;
}

export function createSettingsService(repository: SettingsRepository) {
  return {
    async getPassScore(): Promise<number> {
      const value = await repository.get("pass_score");
      const parsed = globalSettingsSchema.shape.passScore.safeParse(value);
      return parsed.success ? parsed.data : defaultGlobalSettings.passScore;
    },
    async getExamQuestionCount(): Promise<number> {
      const value = await repository.get("exam_question_count");
      const parsed = globalSettingsSchema.shape.examQuestionCount.safeParse(value);
      return parsed.success ? parsed.data : defaultGlobalSettings.examQuestionCount;
    },
    async getAllSettings(): Promise<GlobalSettings> {
      const raw = await repository.getAll();
      return {
        passScore: globalSettingsSchema.shape.passScore.safeParse(raw.pass_score).success ? (raw.pass_score as number) : defaultGlobalSettings.passScore,
        examQuestionCount: globalSettingsSchema.shape.examQuestionCount.safeParse(raw.exam_question_count).success ? (raw.exam_question_count as number) : defaultGlobalSettings.examQuestionCount,
        retriesPerStage: globalSettingsSchema.shape.retriesPerStage.safeParse(raw.retries_per_stage).success ? (raw.retries_per_stage as number) : defaultGlobalSettings.retriesPerStage,
        generationsPerHour: globalSettingsSchema.shape.generationsPerHour.safeParse(raw.generations_per_hour).success ? (raw.generations_per_hour as number) : defaultGlobalSettings.generationsPerHour,
        activeModulesLimit: globalSettingsSchema.shape.activeModulesLimit.safeParse(raw.active_modules_limit).success ? (raw.active_modules_limit as number) : defaultGlobalSettings.activeModulesLimit,
        aiKeysLimit: globalSettingsSchema.shape.aiKeysLimit.safeParse(raw.ai_keys_limit).success ? (raw.ai_keys_limit as number) : defaultGlobalSettings.aiKeysLimit,
        maxFileSizeMb: globalSettingsSchema.shape.maxFileSizeMb.safeParse(raw.max_file_size_mb).success ? (raw.max_file_size_mb as number) : defaultGlobalSettings.maxFileSizeMb,
        minSubtopics: globalSettingsSchema.shape.minSubtopics.safeParse(raw.min_subtopics).success ? (raw.min_subtopics as number) : defaultGlobalSettings.minSubtopics,
        maxSubtopics: globalSettingsSchema.shape.maxSubtopics.safeParse(raw.max_subtopics).success ? (raw.max_subtopics as number) : defaultGlobalSettings.maxSubtopics,
        maintenanceMode: globalSettingsSchema.shape.maintenanceMode.safeParse(raw.maintenance_mode).success ? (raw.maintenance_mode as boolean) : defaultGlobalSettings.maintenanceMode,
        globalAnnouncement: globalSettingsSchema.shape.globalAnnouncement.safeParse(raw.global_announcement).success ? (raw.global_announcement as string) : defaultGlobalSettings.globalAnnouncement,
      };
    },
    async updateSettings(input: unknown, adminId: string): Promise<SettingsResult<true>> {
      const parsed = globalSettingsSchema.safeParse(input);
      if (!parsed.success) return { ok: false, error: { code: "INVALID_SETTINGS", message: "Invalid settings values." } };
      const data = parsed.data;
      if (data.minSubtopics > data.maxSubtopics) return { ok: false, error: { code: "INVALID_SETTINGS", message: "Minimum subtopics cannot exceed maximum subtopics." } };
      
      try {
        await repository.set("pass_score", data.passScore, adminId);
        await repository.set("exam_question_count", data.examQuestionCount, adminId);
        await repository.set("retries_per_stage", data.retriesPerStage, adminId);
        await repository.set("generations_per_hour", data.generationsPerHour, adminId);
        await repository.set("active_modules_limit", data.activeModulesLimit, adminId);
        await repository.set("ai_keys_limit", data.aiKeysLimit, adminId);
        await repository.set("max_file_size_mb", data.maxFileSizeMb, adminId);
        await repository.set("min_subtopics", data.minSubtopics, adminId);
        await repository.set("max_subtopics", data.maxSubtopics, adminId);
        await repository.set("maintenance_mode", data.maintenanceMode, adminId);
        await repository.set("global_announcement", data.globalAnnouncement, adminId);
        return { ok: true, value: true };
      } catch {
        return { ok: false, error: { code: "SETTINGS_STORAGE_ERROR", message: "Failed to update settings." } };
      }
    },
  };
}
