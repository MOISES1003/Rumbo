import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

const packageRoot = fileURLToPath(new URL(".", import.meta.url));
const workspaceRoot = resolve(packageRoot, "../..");

if (!process.env.DATABASE_URL_UNPOOLED?.trim()) {
  delete process.env.DATABASE_URL_UNPOOLED;
}

config({
  path: [
    resolve(workspaceRoot, "apps/web/.env.local"),
    resolve(workspaceRoot, ".env.local"),
    resolve(workspaceRoot, ".env"),
  ],
});

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  ...(process.env.DATABASE_URL_UNPOOLED
    ? { datasource: { url: process.env.DATABASE_URL_UNPOOLED } }
    : {}),
});
