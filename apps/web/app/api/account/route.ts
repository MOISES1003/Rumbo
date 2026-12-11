import { db } from "@rumbo/db";
import { getCurrentUser } from "@/lib/current-user";

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  await db.user.delete({ where: { id: user.id } });
  return new Response(null, { status: 204 });
}
