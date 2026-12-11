import { parseDatabaseEnv } from "@rumbo/db/env";

export const env = parseDatabaseEnv(process.env);
