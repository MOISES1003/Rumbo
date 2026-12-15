import { container } from "@/lib/container";
import { getRawSessionFromRequest } from "@/lib/session";

export async function GET(request: Request) {
  const session = await getRawSessionFromRequest(request);
  if (!session) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (session.user.status === "suspended") return Response.json({ error: "SUSPENDED" }, { status: 403 });

  const result = await container.profile().getByUserId(session.user.id);
  if (!result.ok) return Response.json({ error: result.error.code }, { status: 404 });
  return Response.json(result.value);
}

export async function PUT(request: Request) {
  const session = await getRawSessionFromRequest(request);
  if (!session) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (session.user.status === "suspended") return Response.json({ error: "SUSPENDED" }, { status: 403 });

  const result = await container.profile().saveByUserId(session.user.id, await request.json());
  if (!result.ok) return Response.json({ error: result.error.code }, { status: 400 });
  return Response.json(result.value);
}
