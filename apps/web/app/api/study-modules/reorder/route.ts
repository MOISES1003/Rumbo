import { db } from "@rumbo/db";
import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { readRequestJson } from "@/lib/request-json";

const reorderSchema = z.object({
  orderedIds: z.array(z.string().uuid()),
});

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = await readRequestJson(request);
  if (!body.ok)
    return Response.json({ error: "invalid-json" }, { status: 400 });
  const parsed = reorderSchema.safeParse(body.value);
  if (
    !parsed.success ||
    new Set(parsed.data.orderedIds).size !== parsed.data.orderedIds.length
  ) {
    return Response.json({ error: "invalid-order" }, { status: 400 });
  }

  const reordered = await db.$transaction(async (transaction) => {
    const current = await transaction.studyModule.findMany({
      where: { userId: user.id },
      select: { id: true },
    });
    const currentIds = new Set(current.map((module) => module.id));
    if (
      currentIds.size !== parsed.data.orderedIds.length ||
      parsed.data.orderedIds.some((id) => !currentIds.has(id))
    ) {
      return false;
    }

    for (const [position, id] of parsed.data.orderedIds.entries()) {
      await transaction.studyModule.updateMany({
        where: { id, userId: user.id },
        data: { position, updatedAt: new Date() },
      });
    }
    return true;
  });

  if (!reordered) {
    return Response.json({ error: "module-list-changed" }, { status: 409 });
  }
  return Response.json({ ok: true });
}
