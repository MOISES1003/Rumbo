import {
  createEvaluationService,
  createLearnerProfileService,
  createLessonService,
  createStudyModuleService,
  createTopicService,
} from "@rumbo/core";
import {
  createEvaluationRepository,
  createLearnerProfileRepository,
  createLessonRepository,
  createStudyModuleRepository,
  createTopicRepository,
} from "@rumbo/db";

/** Composition root for the MCP adapter: same core services as the web app. */
export const mcpContainer = {
  studyModules: () => createStudyModuleService(createStudyModuleRepository()),
  topics: () => createTopicService(createTopicRepository()),
  profile: () => createLearnerProfileService(createLearnerProfileRepository()),
  evaluations: () => createEvaluationService(createEvaluationRepository()),
  lessons: () => createLessonService(createLessonRepository()),
};
