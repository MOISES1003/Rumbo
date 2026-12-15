import { validateProviderKey } from "@rumbo/ai";
import {
  createCredentialService,
  createEvaluationService,
  createLearnerProfileService,
  createLessonService,
  createSettingsService,
  createStudyModuleService,
  createTopicService,
} from "@rumbo/core";
import {
  createCredentialRepository,
  createEvaluationRepository,
  createLearnerProfileRepository,
  createLessonRepository,
  createStudyModuleRepository,
  createTopicRepository,
} from "@rumbo/db";
import { getAiModelService, recordDiscoveredModels } from "@/lib/ai-models";
import { createSettingsRepository } from "@/lib/settings";

/**
 * Composition root (server only): the single place that wires core services
 * to their adapters. Route handlers and Server Components use `container`
 * instead of instantiating services/repositories inline.
 */
export const container = {
  studyModules: () => createStudyModuleService(createStudyModuleRepository()),
  topics: () => createTopicService(createTopicRepository()),
  profile: () => createLearnerProfileService(createLearnerProfileRepository()),
  evaluations: (passScore?: number) => createEvaluationService(createEvaluationRepository(), passScore),
  settings: () => createSettingsService(createSettingsRepository()),
  lessons: () => createLessonService(createLessonRepository()),
  aiModels: () => getAiModelService(),
  credentials: () => {
    const encryptionKey = process.env.ENCRYPTION_KEY;
    if (!encryptionKey) throw new Error("ENCRYPTION_KEY is not configured.");
    return createCredentialService({
      encryptionKey,
      validateKey: validateProviderKey,
      onModelsDiscovered: async (_provider, models) => recordDiscoveredModels("user_key", models),
      repository: createCredentialRepository(),
    });
  },
};
