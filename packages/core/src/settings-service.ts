import { type AppSettings, appSettingsSchema } from "./app-settings";
import type { Result } from "./index";

export interface AppSettingsRecord {
  readonly key: string;
  readonly value: unknown;
}

export interface AppSettingsRepository {
  list(): Promise<readonly AppSettingsRecord[]>;
}

export interface AppSettingsError {
  readonly code: "invalid-settings";
}

const APP_SETTING_KEYS = new Set([
  "passingScore",
  "examQuestionCount",
  "stageRegenerationLimit",
  "generationsPerUserPerHour",
  "activeModulesPerUser",
  "aiKeysPerUser",
  "syllabusFileSizeMb",
  "generatedSubtopics",
  "enabledTopicModes",
  "enabledAIProviders",
  "maintenanceMode",
  "globalNotice",
]);

export async function getAppSettings(
  repository: AppSettingsRepository,
): Promise<Result<AppSettings, AppSettingsError>> {
  const values: Record<string, unknown> = {};

  for (const setting of await repository.list()) {
    if (!APP_SETTING_KEYS.has(setting.key)) {
      return { ok: false, error: { code: "invalid-settings" } };
    }
    values[setting.key] = setting.value;
  }

  const parsed = appSettingsSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: { code: "invalid-settings" } };
  }

  return { ok: true, value: parsed.data };
}
