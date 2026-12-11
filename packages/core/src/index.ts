export type Result<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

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
  type LearnerProfile,
  learnerProfileSchema,
} from "./learner-profile";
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
