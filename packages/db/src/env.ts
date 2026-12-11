import { z } from "zod";

const databaseEnvSchema = z.object({
  DATABASE_URL: z
    .string()
    .url()
    .refine(
      (value) =>
        value.startsWith("postgres://") || value.startsWith("postgresql://"),
      "DATABASE_URL debe usar el protocolo PostgreSQL.",
    ),
});

export function parseDatabaseEnv(
  environment: Record<string, string | undefined>,
) {
  return databaseEnvSchema.parse({
    DATABASE_URL: environment.DATABASE_URL,
  });
}
