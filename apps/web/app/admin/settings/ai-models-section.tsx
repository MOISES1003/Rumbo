import Link from "next/link";
import type { AiModelPreferences, AiModelRecord } from "@rumbo/core";
import messages from "../../../messages/es.json";
import { saveAiModelPreferencesAction, syncAiModelsAction } from "./ai-model-actions";

const copy = messages.admin.models;

const statusLabels: Record<AiModelRecord["status"], string> = {
  available: copy.status.available,
  deprecated: copy.status.deprecated,
  unreachable: copy.status.unreachable,
};

const sourceLabels: Record<AiModelRecord["source"], string> = {
  seed: copy.source.seed,
  admin_key: copy.source.admin_key,
  user_key: copy.source.user_key,
  runtime: copy.source.runtime,
};

export interface AiModelsFeedback {
  kind: "synced" | "saved" | "error" | "invalid";
  detail?: string;
}

function feedbackText(feedback: AiModelsFeedback): string {
  if (feedback.kind === "synced") return copy.feedback.synced.replace("{count}", feedback.detail ?? "0");
  if (feedback.kind === "saved") return copy.feedback.saved;
  if (feedback.kind === "invalid") return copy.feedback.invalid;
  if (feedback.detail === "NO_ADMIN_KEY") return copy.feedback.noKey;
  if (feedback.detail === "ENCRYPTION_KEY_MISSING") return copy.feedback.configuration;
  return copy.feedback.syncError;
}

export function AiModelsSection({ catalog, preferences, lastSyncedAt, hasAdminKey, feedback }: {
  catalog: AiModelRecord[];
  preferences: AiModelPreferences;
  lastSyncedAt: Date | null;
  hasAdminKey: boolean;
  feedback: AiModelsFeedback | null;
}) {
  const selectable = catalog.filter((model) => model.status === "available" && model.supportsStructured);
  const knownIds = new Set(selectable.map((model) => model.modelId));
  const missing = [preferences.defaultModel, ...preferences.fallbacks].filter((modelId) => !knownIds.has(modelId));
  const defaultOptions = [...selectable.map((model) => model.modelId), ...new Set(missing)];
  const keepFallback = preferences.fallbacks.filter((modelId) => !knownIds.has(modelId));
  const fallbackOptions = ["", ...selectable.map((model) => model.modelId), ...new Set(keepFallback)];

  return (
    <section className="settings-section">
      <div className="settings-section-header">
        <div>
          <h2>{copy.title}</h2>
          <p className="muted">{copy.description}</p>
        </div>
        <form action={syncAiModelsAction}>
          <button className="button secondary" type="submit">{copy.sync}</button>
        </form>
      </div>

      <p className="muted" style={{ fontSize: "0.85rem" }}>
        {lastSyncedAt ? copy.lastSync.replace("{date}", new Intl.DateTimeFormat("es", { dateStyle: "medium", timeStyle: "short" }).format(lastSyncedAt)) : copy.neverSynced}
        {!hasAdminKey && ` ${copy.syncNeedsKey}`}
      </p>

      {feedback && (
        <p className={feedback.kind === "error" || feedback.kind === "invalid" ? "form-error" : "muted"} role="status">
          {feedbackText(feedback)}
        </p>
      )}

      <form action={saveAiModelPreferencesAction} className="module-form" style={{ marginTop: "12px" }}>
        <div className="field">
          <label htmlFor="defaultModel">{copy.defaultModel}</label>
          <select id="defaultModel" name="defaultModel" defaultValue={preferences.defaultModel} required>
            {defaultOptions.map((modelId) => (
              <option key={modelId} value={modelId}>{modelId}{knownIds.has(modelId) ? "" : ` ${copy.unavailableSuffix}`}</option>
            ))}
          </select>
        </div>
        <div className="profile-grid">
          <div className="field">
            <label htmlFor="fallback1">{copy.fallback1}</label>
            <select id="fallback1" name="fallback1" defaultValue={preferences.fallbacks[0] ?? ""}>
              {fallbackOptions.map((modelId) => <option key={modelId || "none"} value={modelId}>{modelId || copy.none}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="fallback2">{copy.fallback2}</label>
            <select id="fallback2" name="fallback2" defaultValue={preferences.fallbacks[1] ?? ""}>
              {fallbackOptions.map((modelId) => <option key={modelId || "none"} value={modelId}>{modelId || copy.none}</option>)}
            </select>
          </div>
        </div>
        {missing.length > 0 && <p className="form-error" role="alert">{copy.missingWarning}</p>}
        <div className="form-actions">
          <button className="button" type="submit">{copy.save}</button>
        </div>
      </form>

      <details style={{ marginTop: "16px" }}>
        <summary>{copy.catalogTitle.replace("{count}", String(catalog.length))}</summary>
        <ul className="model-catalog">
          {catalog.map((model) => (
            <li key={model.modelId}>
              <strong>{model.modelId}</strong>
              <span className={`status-pill model-status-${model.status}`}>{statusLabels[model.status]}</span>
              <span className="muted">{sourceLabels[model.source]}</span>
              {model.lastErrorCode && <span className="muted">{copy.lastError.replace("{code}", model.lastErrorCode)}</span>}
            </li>
          ))}
        </ul>
      </details>

      <p className="muted" style={{ fontSize: "0.85rem", marginTop: "12px" }}>
        {copy.keyHint} <Link className="text-link" href="/credentials">{copy.keyLink}</Link>
      </p>
    </section>
  );
}
