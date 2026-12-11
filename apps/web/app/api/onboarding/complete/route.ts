import { db } from "@rumbo/db";
import { z } from "zod";
import { loadAppSettings } from "@/lib/app-settings";
import { getCurrentUser } from "@/lib/current-user";
import { readRequestJson } from "@/lib/request-json";

const completionSchema = z.object({ mode: z.enum(["ai", "explore"]) });

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = await readRequestJson(request);
  if (!body.ok)
    return Response.json({ error: "invalid-json" }, { status: 400 });

  const parsed = completionSchema.safeParse(body.value);
  if (!parsed.success) {
    return Response.json({ error: "invalid-completion-mode" }, { status: 400 });
  }

  const profile = await db.learnerProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!profile) {
    return Response.json({ error: "profile-required" }, { status: 409 });
  }

  if (parsed.data.mode === "ai") {
    const settings = await loadAppSettings();
    if (!settings.ok) {
      return Response.json({ error: "settings-unavailable" }, { status: 500 });
    }

    const credential = await db.aICredential.findFirst({
      where: {
        userId: user.id,
        status: "valid",
        provider: { in: settings.value.enabledAIProviders },
      },
      select: { id: true },
    });
    if (!credential) {
      return Response.json({ error: "valid-key-required" }, { status: 409 });
    }
  }

  await db.user.update({
    where: { id: user.id },
    data: {
      aiEnabled: parsed.data.mode === "ai",
      onboardingComplete: true,
      updatedAt: new Date(),
    },
  });

  return Response.json({ ok: true, mode: parsed.data.mode });
}
