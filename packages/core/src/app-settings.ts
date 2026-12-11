import { z } from "zod";
import { aiProviderSchema } from "./provider";

export const appSettingsSchema = z
  .object({
    passingScore: z.number().int().min(50).max(100),
    examQuestionCount: z.object({
      minimum: z.number().int().min(5).max(20),
      default: z.number().int().min(5).max(20),
      maximum: z.number().int().min(5).max(20),
    }),
    stageRegenerationLimit: z.number().int().min(0).max(10),
    generationsPerUserPerHour: z.number().int().min(5).max(200),
    activeModulesPerUser: z.number().int().min(1).max(100),
    aiKeysPerUser: z.number().int().min(1).max(5),
    syllabusFileSizeMb: z.number().int().min(1).max(10),
    generatedSubtopics: z.object({
      minimum: z.number().int().min(1).max(30),
      maximum: z.number().int().min(1).max(30),
    }),
    enabledTopicModes: z.array(z.enum(["full", "quick", "imported"])).min(1),
    enabledAIProviders: z.array(aiProviderSchema).min(1),
    maintenanceMode: z.boolean(),
    globalNotice: z.string().max(280),
  })
  .superRefine((settings, context) => {
    if (
      settings.examQuestionCount.minimum > settings.examQuestionCount.default
    ) {
      context.addIssue({
        code: "custom",
        message: "El mínimo no puede superar el valor predeterminado.",
        path: ["examQuestionCount", "default"],
      });
    }

    if (
      settings.examQuestionCount.default > settings.examQuestionCount.maximum
    ) {
      context.addIssue({
        code: "custom",
        message: "El valor predeterminado no puede superar el máximo.",
        path: ["examQuestionCount", "maximum"],
      });
    }

    if (
      settings.generatedSubtopics.minimum > settings.generatedSubtopics.maximum
    ) {
      context.addIssue({
        code: "custom",
        message: "El mínimo de subtemas no puede superar el máximo.",
        path: ["generatedSubtopics", "maximum"],
      });
    }
  });

export type AppSettings = z.infer<typeof appSettingsSchema>;
