import { z } from "zod";

export const AI_PROVIDER_IDS = [
  "google",
  "anthropic",
  "openai",
  "groq",
  "openrouter",
] as const;

export const aiProviderSchema = z.enum(AI_PROVIDER_IDS);
export type AIProviderId = z.infer<typeof aiProviderSchema>;
