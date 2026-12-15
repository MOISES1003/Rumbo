import { redirect } from "next/navigation";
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
    <main className="modules-page">
      <header className="modules-header">
        <Link className="brand" href="/dashboard">{messages.brand.name}</Link>
        <p className="eyebrow">{copy.eyebrow}</p>
        <div className="modules-title-row">
          <div>
            <h1>{copy.settings}</h1>
            <p className="muted">Establece los parámetros globales que rigen toda la plataforma.</p>
          </div>
          <Link className="button secondary" href="/admin">← Volver al panel</Link>
        </div>
      </header>

      <AiModelsSection catalog={catalog} preferences={preferences} lastSyncedAt={lastSyncedAt} hasAdminKey={adminHasKey} feedback={parseFeedback(searchParams)} />

      <form action={updateSettingsAction} className="module-form" style={{ maxWidth: "800px" }}>
        <div className="profile-grid">
          <div className="field">
            <label htmlFor="passScore">Nota mínima para aprobar (%) [50 - 100]</label>
            <input id="passScore" name="passScore" type="number" min="50" max="100" defaultValue={settings.passScore} required />
          </div>
          <div className="field">
            <label htmlFor="examQuestionCount">Preguntas por examen [5 - 20]</label>
            <input id="examQuestionCount" name="examQuestionCount" type="number" min="5" max="20" defaultValue={settings.examQuestionCount} required />
          </div>
        </div>

        <div className="profile-grid">
          <div className="field">
            <label htmlFor="retriesPerStage">Regeneraciones por etapa [0 - 10]</label>
            <input id="retriesPerStage" name="retriesPerStage" type="number" min="0" max="10" defaultValue={settings.retriesPerStage} required />
          </div>
          <div className="field">
            <label htmlFor="generationsPerHour">Generaciones por hora [5 - 200]</label>
            <input id="generationsPerHour" name="generationsPerHour" type="number" min="5" max="200" defaultValue={settings.generationsPerHour} required />
          </div>
        </div>

        <div className="profile-grid">
          <div className="field">
            <label htmlFor="activeModulesLimit">Módulos activos por usuario [1 - 100]</label>
            <input id="activeModulesLimit" name="activeModulesLimit" type="number" min="1" max="100" defaultValue={settings.activeModulesLimit} required />
          </div>
          <div className="field">
            <label htmlFor="aiKeysLimit">Keys de Gemini por usuario [1 - 5]</label>
            <input id="aiKeysLimit" name="aiKeysLimit" type="number" min="1" max="5" defaultValue={settings.aiKeysLimit} required />
          </div>
        </div>

        <div className="profile-grid">
          <div className="field">
            <label htmlFor="maxFileSizeMb">Tamaño máximo de archivo (MB) [1 - 10]</label>
            <input id="maxFileSizeMb" name="maxFileSizeMb" type="number" min="1" max="10" defaultValue={settings.maxFileSizeMb} required />
          </div>
          <div className="field">
            <label htmlFor="minSubtopics">Subtemas mín. / máx. [1 - 30]</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <input id="minSubtopics" name="minSubtopics" type="number" min="1" max="30" defaultValue={settings.minSubtopics} required />
              <input id="maxSubtopics" name="maxSubtopics" type="number" min="1" max="30" defaultValue={settings.maxSubtopics} required />
            </div>
          </div>
        </div>

        <div className="field checkbox-field">
          <input id="maintenanceMode" name="maintenanceMode" type="checkbox" defaultChecked={settings.maintenanceMode} />
          <label htmlFor="maintenanceMode" style={{ display: "inline" }}>Modo mantenimiento (bloquea nuevas generaciones)</label>
        </div>

        <div className="field">
          <label htmlFor="globalAnnouncement">Aviso global en la app (máx. 280 caracteres)</label>
          <textarea id="globalAnnouncement" name="globalAnnouncement" maxLength={280} defaultValue={settings.globalAnnouncement} />
        </div>

        <div className="form-actions">
          <button className="button" type="submit">{copy.save}</button>
        </div>
      </form>
    </main>
  );
}
