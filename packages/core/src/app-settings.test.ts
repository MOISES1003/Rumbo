import { describe, expect, it } from "vitest";
import { type AppSettingsRepository, getAppSettings } from "./settings-service";

const validSettings = [
  { key: "passingScore", value: 70 },
  { key: "examQuestionCount", value: { minimum: 8, default: 10, maximum: 12 } },
  { key: "stageRegenerationLimit", value: 3 },
  { key: "generationsPerUserPerHour", value: 30 },
  { key: "activeModulesPerUser", value: 20 },
  { key: "aiKeysPerUser", value: 3 },
  { key: "syllabusFileSizeMb", value: 5 },
  { key: "generatedSubtopics", value: { minimum: 3, maximum: 12 } },
  { key: "enabledTopicModes", value: ["full", "quick", "imported"] },
  {
    key: "enabledAIProviders",
    value: ["google", "anthropic", "openai", "groq", "openrouter"],
  },
  { key: "maintenanceMode", value: false },
  { key: "globalNotice", value: "" },
] as const;

describe("getAppSettings", () => {
  it("loads settings only from validated database rows", async () => {
    const repository: AppSettingsRepository = {
      list: async () => validSettings,
    };

    const result = await getAppSettings(repository);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.passingScore).toBe(70);
      expect(result.value.enabledAIProviders).toHaveLength(5);
    }
  });

  it("fails explicitly when required settings are missing", async () => {
    const repository: AppSettingsRepository = { list: async () => [] };

    await expect(getAppSettings(repository)).resolves.toEqual({
      ok: false,
      error: { code: "invalid-settings" },
    });
  });

  it("rejects an invalid stored override", async () => {
    const repository: AppSettingsRepository = {
      list: async () =>
        validSettings.map((setting) =>
          setting.key === "passingScore" ? { ...setting, value: 30 } : setting,
        ),
    };

    await expect(getAppSettings(repository)).resolves.toEqual({
      ok: false,
      error: { code: "invalid-settings" },
    });
  });

  it("rejects unknown database settings", async () => {
    const repository: AppSettingsRepository = {
      list: async () => [...validSettings, { key: "unknown", value: true }],
    };

    await expect(getAppSettings(repository)).resolves.toEqual({
      ok: false,
      error: { code: "invalid-settings" },
    });
  });
});
