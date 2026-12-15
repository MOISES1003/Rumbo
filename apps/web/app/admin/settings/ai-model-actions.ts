"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clearAiModelCache, syncGeminiCatalogForAdmin } from "@/lib/ai-models";
import { container } from "@/lib/container";
import { getCurrentSession } from "@/lib/session";

async function requireAdmin() {
  const session = await getCurrentSession();
  if (!session || session.user.role !== "admin") redirect("/dashboard");
  return session.user.id;
}

export async function syncAiModelsAction() {
  const adminId = await requireAdmin();
  const result = await syncGeminiCatalogForAdmin(adminId);
  if (!result.ok) redirect(`/admin/settings?models=error&reason=${result.code}`);
  revalidatePath("/admin/settings");
  redirect(`/admin/settings?models=synced&count=${result.models}`);
}

export async function saveAiModelPreferencesAction(formData: FormData) {
  const adminId = await requireAdmin();
  const fallbacks = [formData.get("fallback1"), formData.get("fallback2")]
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter((value) => value.length > 0);

  const result = await container.aiModels().savePreferences({ defaultModel: String(formData.get("defaultModel") ?? "").trim(), fallbacks }, adminId);
  if (!result.ok) redirect(`/admin/settings?models=invalid&reason=${result.error.code}`);

  clearAiModelCache();
  revalidatePath("/admin/settings");
  redirect("/admin/settings?models=saved");
}
