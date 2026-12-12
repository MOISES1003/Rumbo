import {
  calculateModuleProgress,
  createStudyModule,
  studyModuleSchema,
} from "@rumbo/core";
import { db } from "@rumbo/db";
import { loadAppSettings } from "@/lib/app-settings";
import { getCurrentUser } from "@/lib/current-user";
import { readRequestJson } from "@/lib/request-json";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const modules = await db.studyModule.findMany({
    where: { userId: user.id },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    include: {
      topics: {
        select: {
          id: true,
          parentId: true,
          title: true,
          description: true,
          mode: true,
          status: true,
          position: true,
        },
      },
    },
  });

  return Response.json({
    modules: modules.map((module) => ({
      ...module,
      progress: calculateModuleProgress(module.topics),
    })),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = await readRequestJson(request);
  if (!body.ok)
    return Response.json({ error: "invalid-json" }, { status: 400 });

  const parsed = studyModuleSchema.safeParse(body.value);
  if (!parsed.success) {
    return Response.json({ error: "invalid-module" }, { status: 400 });
  }

  const settings = await loadAppSettings();
  if (!settings.ok) {
    return Response.json({ error: "settings-unavailable" }, { status: 500 });
  }

  const created = await createStudyModule(
    {
      createWithinActiveLimit: (userId, input, maximumActiveModules) =>
        db.$transaction(
          async (transaction) => {
            const activeCount = await transaction.studyModule.count({
              where: { userId, archivedAt: null },
            });
            if (activeCount >= maximumActiveModules) return null;

            const lastModule = await transaction.studyModule.findFirst({
              where: { userId },
              orderBy: { position: "desc" },
              select: { position: true },
            });

            return transaction.studyModule.create({
              data: {
                ...input,
                userId,
                position: (lastModule?.position ?? -1) + 1,
              },
            });
          },
          { isolationLevel: "Serializable" },
        ),
    },
    user.id,
    parsed.data,
    settings.value.activeModulesPerUser,
  );

  if (!created.ok) {
    return Response.json({ error: "module-limit-reached" }, { status: 409 });
  }
  return Response.json({ module: created.value, progress: 0 }, { status: 201 });
}
