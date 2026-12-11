import { z } from "zod";

const authEnvironmentSchema = z.object({
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  ADMIN_EMAIL: z.email().optional(),
});

export function parseAuthEnvironment(
  environment: Record<string, string | undefined>,
) {
  return authEnvironmentSchema.parse(environment);
}
