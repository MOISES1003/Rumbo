import { redirect } from "next/navigation";
import { Button, Textarea, TextField } from "@rumbo/ui";
import Link from "next/link";
import messages from "../../../messages/es.json";
import { container } from "../../../lib/container";
import { getCurrentSession } from "../../../lib/session";
import { hasAdminGeminiKey, syncGeminiCatalogForAdmin } from "../../../lib/ai-models";
import { AiModelsSection, type AiModelsFeedback } from "./ai-models-section";

const AUTO_SYNC_MS = 24 * 60 * 60 * 1000;

function parseFeedback(params: { models?: string; count?: string; reason?: string }): AiModelsFeedback | null {
  if (params.models === "synced") return { kind: "synced", detail: params.count };
  if (params.models === "saved") return { kind: "saved" };
  if (params.models === "invalid") return { kind: "invalid", detail: params.reason };
  if (params.models === "error") return { kind: "error", detail: params.reason };
  return null;
}

export default async function AdminSettingsPage({ searchParams }: { searchParams: { models?: string; count?: string; reason?: string } }) {
  const session = await getCurrentSession();
  if (!session || session.user.role !== "admin") redirect("/dashboard");

  const service = container.settings();
  const settings = await service.getAllSettings();
  const copy = messages.admin;

  const modelService = container.aiModels();
  const adminHasKey = await hasAdminGeminiKey(session.user.id);
  let lastSyncedAt = await modelService.getLastSyncedAt();
  if (adminHasKey && (!lastSyncedAt || Date.now() - lastSyncedAt.getTime() > AUTO_SYNC_MS)) {
    const sync = await syncGeminiCatalogForAdmin(session.user.id).catch(() => null);
    if (sync?.ok) lastSyncedAt = sync.at;
  }
  const [catalog, preferences] = await Promise.all([modelService.getCatalog(), modelService.getPreferences()]);

  async function updateSettingsAction(formData: FormData) {
    "use server";
    const currentSession = await getCurrentSession();
    if (!currentSession || currentSession.user.role !== "admin") throw new Error("Unauthorized");

    const rawInput = {
      passScore: Number(formData.get("passScore")),
      examQuestionCount: Number(formData.get("examQuestionCount")),
      retriesPerStage: Number(formData.get("retriesPerStage")),
      generationsPerHour: Number(formData.get("generationsPerHour")),
      activeModulesLimit: Number(formData.get("activeModulesLimit")),
      aiKeysLimit: Number(formData.get("aiKeysLimit")),
      maxFileSizeMb: Number(formData.get("maxFileSizeMb")),
      minSubtopics: Number(formData.get("minSubtopics")),
      maxSubtopics: Number(formData.get("maxSubtopics")),
      maintenanceMode: formData.get("maintenanceMode") === "on",
      globalAnnouncement: String(formData.get("globalAnnouncement") ?? ""),
    };

    const result = await container.settings().updateSettings(rawInput, currentSession.user.id);
    if (!result.ok) throw new Error(result.error.message);
    redirect("/admin/settings");
  }

  return (
    <main className="mx-auto w-full max-w-[1180px] px-[clamp(20px,5vw,72px)] py-10 max-md:px-5 max-md:py-8">
      <header className="mb-7">
        <Link className="font-bold tracking-[-0.02em] text-primary" href="/dashboard">{messages.brand.name}</Link>
        <p className="mt-6 text-[0.8rem] font-extrabold uppercase tracking-[0.08em] text-primary-strong">{copy.eyebrow}</p>
        <div className="flex items-end justify-between gap-6 max-md:flex-col max-md:items-start">
          <div>
            <h1 className="m-0 my-2 text-[clamp(2rem,5vw,3rem)] tracking-[-0.04em]">{copy.settings}</h1>
            <p className="text-text-muted">Establece los parámetros globales que rigen toda la plataforma.</p>
          </div>
          <Link className="inline-flex min-h-[46px] items-center justify-center rounded-control bg-surface-muted px-4 font-bold text-text hover:bg-border" href="/admin">← Volver al panel</Link>
        </div>
      </header>

      <AiModelsSection catalog={catalog} preferences={preferences} lastSyncedAt={lastSyncedAt} hasAdminKey={adminHasKey} feedback={parseFeedback(searchParams)} />

      <form action={updateSettingsAction} className="mb-7 grid max-w-[800px] gap-[18px] rounded-panel border border-border bg-surface p-[clamp(22px,4vw,36px)]">
        <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
          <TextField id="passScore" label="Nota mínima para aprobar (%) [50 - 100]" name="passScore" type="number" min="50" max="100" defaultValue={settings.passScore} required />
          <TextField id="examQuestionCount" label="Preguntas por examen [5 - 20]" name="examQuestionCount" type="number" min="5" max="20" defaultValue={settings.examQuestionCount} required />
        </div>

        <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
          <TextField id="retriesPerStage" label="Regeneraciones por etapa [0 - 10]" name="retriesPerStage" type="number" min="0" max="10" defaultValue={settings.retriesPerStage} required />
          <TextField id="generationsPerHour" label="Generaciones por hora [5 - 200]" name="generationsPerHour" type="number" min="5" max="200" defaultValue={settings.generationsPerHour} required />
        </div>

        <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
          <TextField id="activeModulesLimit" label="Módulos activos por usuario [1 - 100]" name="activeModulesLimit" type="number" min="1" max="100" defaultValue={settings.activeModulesLimit} required />
          <TextField id="aiKeysLimit" label="Keys de Gemini por usuario [1 - 5]" name="aiKeysLimit" type="number" min="1" max="5" defaultValue={settings.aiKeysLimit} required />
        </div>

        <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
          <TextField id="maxFileSizeMb" label="Tamaño máximo de archivo (MB) [1 - 10]" name="maxFileSizeMb" type="number" min="1" max="10" defaultValue={settings.maxFileSizeMb} required />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            <TextField id="minSubtopics" label="Subtemas mín. [1 - 30]" name="minSubtopics" type="number" min="1" max="30" defaultValue={settings.minSubtopics} required />
            <TextField id="maxSubtopics" label="Subtemas máx. [1 - 30]" name="maxSubtopics" type="number" min="1" max="30" defaultValue={settings.maxSubtopics} required />
          </div>
        </div>

        <div className="flex min-h-11 items-center gap-2">
          <input id="maintenanceMode" name="maintenanceMode" type="checkbox" defaultChecked={settings.maintenanceMode} />
          <label htmlFor="maintenanceMode" style={{ display: "inline" }}>Modo mantenimiento (bloquea nuevas generaciones)</label>
        </div>

        <Textarea id="globalAnnouncement" label="Aviso global en la app (máx. 280 caracteres)" name="globalAnnouncement" maxLength={280} defaultValue={settings.globalAnnouncement} />

        <div className="flex gap-3">
          <Button type="submit">{copy.save}</Button>
        </div>
      </form>
    </main>
  );
}
