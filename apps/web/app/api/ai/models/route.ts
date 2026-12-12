import { listAIModels } from "@rumbo/ai";
import { aiProviderSchema } from "@rumbo/core";
import { getUserAIKey } from "@/lib/ai-credential";
import { loadAppSettings } from "@/lib/app-settings";
import { getCurrentUser } from "@/lib/current-user";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const provider = aiProviderSchema.safeParse(
    new URL(request.url).searchParams.get("provider"),
  );
  if (!provider.success) {
    return Response.json({ error: "invalid-provider" }, { status: 400 });
  }

  const settings = await loadAppSettings();
  if (!settings.ok) {
    return Response.json({ error: "settings-unavailable" }, { status: 500 });
  }
  if (!settings.value.enabledAIProviders.includes(provider.data)) {
    return Response.json({ error: "provider-disabled" }, { status: 403 });
  }

  const key = await getUserAIKey(user.id, provider.data);
  if (!key.ok) {
    const status = key.error === "key-required" ? 409 : 500;
    return Response.json({ error: key.error }, { status });
  }

  const models = await listAIModels(provider.data, key.value);
  if (!models.ok) {
    const status = models.error.code === "invalid-key" ? 422 : 503;
    return Response.json({ error: models.error.code }, { status });
  }
  return Response.json({ models: models.value });
}
