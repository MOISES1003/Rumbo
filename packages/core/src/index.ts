export type Result<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export {
  type AIGenerationRateLimitError,
  type AIGenerationRateLimitRepository,
  reserveAIGeneration,
} from "./ai-generation-rate-limit";
export {
  type AppSettings,
  appSettingsSchema,
} from "./app-settings";
export {
  type CredentialCryptoError,
  decryptCredential,
  type EncryptedCredential,
  encryptCredential,
} from "./credential-crypto";
export {
  type ExerciseEvaluationError,
  evaluateObjectiveExercise,
  exerciseAnswerSchema,
} from "./evaluation";
export {
  type LearnerProfile,
  learnerProfileSchema,
} from "./learner-profile";
export {
  buildLearningContext,
  type LearningContextInput,
  type LearningContextSegment,
} from "./learning-context";
export {
  exercisesContentSchema,
  getOrGenerateLesson,
  type LessonContent,
  type LessonGenerationError,
  type LessonRecord,
  type LessonRepository,
  type LessonStage,
  lessonContentSchemas,
  lessonStageSchema,
  notesContentSchema,
  readingContentSchema,
  reviewContentSchema,
} from "./lesson";
export {
  AI_PROVIDER_IDS,
  type AIProviderId,
  aiProviderSchema,
} from "./provider";
export {
  type AppSettingsError,
  type AppSettingsRecord,
  type AppSettingsRepository,
  getAppSettings,
} from "./settings-service";
export {
  calculateModuleProgress,
  moduleColorSchema,
  moduleIconSchema,
  type StudyModuleInput,
  startStudyTopic,
  studyModuleSchema,
  type TopicCreationMode,
  type TopicDraft,
  type TopicOutline,
  type TopicStartError,
  topicCreationModeSchema,
  topicOutlineSchema,
  validateTopicOutlineForMode,
} from "./study-module";
export {
  createStudyModule,
  type StudyModuleCreationError,
  type StudyModuleCreationRepository,
} from "./study-module-service";
