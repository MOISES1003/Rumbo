import { learnerProfileSchema } from "@rumbo/core";
import { db } from "@rumbo/db";
import { getCurrentUser } from "@/lib/current-user";
import { readRequestJson } from "@/lib/request-json";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = await readRequestJson(request);
  if (!body.ok)
    return Response.json({ error: "invalid-json" }, { status: 400 });

  const parsed = learnerProfileSchema.safeParse(body.value);
  if (!parsed.success) {
    return Response.json({ error: "invalid-profile" }, { status: 400 });
  }

  const profile = parsed.data;
  await db.learnerProfile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...profile },
    update: {
      ...profile,
      updatedAt: new Date(),
    },
  });

  return Response.json({ ok: true });
}
