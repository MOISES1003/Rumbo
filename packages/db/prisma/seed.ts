import { PrismaClient } from "@prisma/client";
import { defaultGlobalSettings } from "@rumbo/core";

/**
 * Development seed: loads the global app_settings defaults defined in core
 * (PROJECT_SPEC §15.4). Idempotent upserts; safe to re-run. Never run against
 * production data without an explicit decision (AGENTS.md §3).
 */
const db = new PrismaClient();

const defaultSettings: Record<string, unknown> = {
  pass_score: defaultGlobalSettings.passScore,
  exam_question_count: defaultGlobalSettings.examQuestionCount,
  retries_per_stage: defaultGlobalSettings.retriesPerStage,
  generations_per_hour: defaultGlobalSettings.generationsPerHour,
  active_modules_limit: defaultGlobalSettings.activeModulesLimit,
  ai_keys_limit: defaultGlobalSettings.aiKeysLimit,
  max_file_size_mb: defaultGlobalSettings.maxFileSizeMb,
  min_subtopics: defaultGlobalSettings.minSubtopics,
  max_subtopics: defaultGlobalSettings.maxSubtopics,
  maintenance_mode: defaultGlobalSettings.maintenanceMode,
  global_announcement: defaultGlobalSettings.globalAnnouncement,
};

async function main() {
  for (const [key, value] of Object.entries(defaultSettings)) {
    await db.appSetting.upsert({
      where: { key },
      create: { key, value: value as never },
      update: { value: value as never },
    });
  }
  console.log(`Seeded ${Object.keys(defaultSettings).length} app_settings defaults.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
