import { db } from "@rumbo/db";
import { z } from "zod";
import { loadAppSettings } from "@/lib/app-settings";
import { getCurrentUser } from "@/lib/current-user";

const moduleIdSchema = z.string().uuid();
const updateModuleSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(500).optional(),
    objective: z.string().trim().max(500).optional(),
    icon: z.enum(["book", "code", "network", "science", "language"]).optional(),
    color: z
      .enum(["primary", "accent", "info", "success", "warning"])
      .optional(),
    archived: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0);

interface RouteContext {
  readonly params: Promise<{ readonly moduleId: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { moduleId } = await context.params;
  if (!moduleIdSchema.safeParse(moduleId).success) {
    return Response.json({ error: "invalid-module-id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({ error: "invalid-json" }, { status: 400 });
    }
    throw error;
  }
  const parsed = updateModuleSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "invalid-module" }, { status: 400 });
  }

  const { archived, ...changes } = parsed.data;
  let maximumActiveModules: number | null = null;
  if (archived === false) {
    const settings = await loadAppSettings();
    if (!settings.ok) {
      return Response.json({ error: "settings-unavailable" }, { status: 500 });
    }
    maximumActiveModules = settings.value.activeModulesPerUser;
  }

  const result = await db.$transaction(
    async (transaction) => {
      const current = await transaction.studyModule.findFirst({
        where: { id: moduleId, userId: user.id },
        select: { id: true, archivedAt: true },
      });
      if (!current) return { kind: "not-found" as const };

      if (archived === false && current.archivedAt) {
        if (maximumActiveModules === null) {
          return { kind: "settings-unavailable" as const };
        }
        const count = await transaction.studyModule.count({
          where: { userId: user.id, archivedAt: null },
        });
        if (count >= maximumActiveModules) {
          return { kind: "limit-reached" as const };
        }
      }

      const updated = await transaction.studyModule.updateMany({
        where: { id: moduleId, userId: user.id },
        data: {
          ...changes,
          ...(archived === undefined
            ? {}
            : { archivedAt: archived ? new Date() : null }),
          updatedAt: new Date(),
        },
      });
      if (!updated.count) return { kind: "not-found" as const };

      const module = await transaction.studyModule.findFirst({
        where: { id: moduleId, userId: user.id },
      });
      return module
        ? { kind: "updated" as const, module }
        : { kind: "not-found" as const };
    },
    { isolationLevel: "Serializable" },
  );
  if (result.kind === "not-found")
    return Response.json({ error: "module-not-found" }, { status: 404 });
  if (result.kind === "settings-unavailable") {
    return Response.json({ error: "settings-unavailable" }, { status: 500 });
  }
  if (result.kind === "limit-reached") {
    return Response.json({ error: "module-limit-reached" }, { status: 409 });
  }
  return Response.json({ module: result.module });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const { moduleId } = await context.params;
  if (!moduleIdSchema.safeParse(moduleId).success) {
    return Response.json({ error: "invalid-module-id" }, { status: 400 });
  }
  const deleted = await db.studyModule.deleteMany({
    where: { id: moduleId, userId: user.id },
  });
  if (!deleted.count) {
    return Response.json({ error: "module-not-found" }, { status: 404 });
  }
  return new Response(null, { status: 204 });
}
