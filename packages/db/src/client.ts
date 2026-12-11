import { PrismaNeon } from "@prisma/adapter-neon";
import { parseDatabaseEnv } from "./env";
import { PrismaClient } from "./generated/prisma/client";

const { DATABASE_URL } = parseDatabaseEnv(process.env);
const adapter = new PrismaNeon({ connectionString: DATABASE_URL });
const globalForPrisma = globalThis as typeof globalThis & {
  rumboPrisma?: PrismaClient;
};

export const db = globalForPrisma.rumboPrisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.rumboPrisma = db;
}
