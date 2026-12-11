import { PrismaNeon } from "@prisma/adapter-neon";
import { parseDatabaseEnv } from "../src/env";
import { PrismaClient } from "../src/generated/prisma/client";
import { assertDevelopmentSeedEnvironment } from "../src/seed-environment";

assertDevelopmentSeedEnvironment(process.env);

const { DATABASE_URL } = parseDatabaseEnv(process.env);
const adapter = new PrismaNeon({ connectionString: DATABASE_URL });
const db = new PrismaClient({ adapter });

const defaultSettings = [
  ["passingScore", 70],
  ["examQuestionCount", { minimum: 8, default: 10, maximum: 12 }],
  ["stageRegenerationLimit", 3],
  ["generationsPerUserPerHour", 30],
  ["activeModulesPerUser", 20],
  ["aiKeysPerUser", 3],
  ["syllabusFileSizeMb", 5],
  ["generatedSubtopics", { minimum: 3, maximum: 12 }],
  ["enabledTopicModes", ["full", "quick", "imported"]],
  [
    "enabledAIProviders",
    ["google", "anthropic", "openai", "groq", "openrouter"],
  ],
  ["maintenanceMode", false],
  ["globalNotice", ""],
] as const;

async function seedSettings() {
  for (const [key, value] of defaultSettings) {
    await db.appSetting.upsert({
      where: { key },
      create: { key, value },
      update: {},
    });
  }
}

async function seedDemoUser() {
  const demoUser = await db.user.upsert({
    where: { email: "demo@rumbo.test" },
    create: {
      name: "Estudiante de demostración",
      email: "demo@rumbo.test",
      emailVerified: false,
      role: "user",
      status: "active",
      aiEnabled: false,
      onboardingComplete: true,
    },
    update: {},
  });

  await db.learnerProfile.upsert({
    where: { userId: demoUser.id },
    create: {
      userId: demoUser.id,
      goal: "Explorar el espacio de estudio de Rumbo",
      workContext: "",
      level: "beginner",
      language: "es",
      style: { detail: "detailed", manyExamples: true, tone: "Cercano" },
      customRules: [],
      practiceExerciseCount: 10,
    },
    update: {},
  });
}

try {
  await seedSettings();
  await seedDemoUser();
} finally {
  await db.$disconnect();
}
