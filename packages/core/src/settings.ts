import { z } from "zod";

export const passScoreSchema = z.number().int().min(50).max(100);
export const defaultSettings = { passScore: 70, examQuestionCount: 10 } as const;
export interface SettingsRepository { get(key: string): Promise<unknown | null>; }

export function createSettingsService(repository: SettingsRepository) {
  return { async getPassScore(): Promise<number> { const value = await repository.get("pass_score"); const parsed = passScoreSchema.safeParse(value); return parsed.success ? parsed.data : defaultSettings.passScore; }, async getExamQuestionCount(): Promise<number> { const value = await repository.get("exam_question_count"); const parsed = z.number().int().min(5).max(20).safeParse(value); return parsed.success ? parsed.data : defaultSettings.examQuestionCount; } };
}
