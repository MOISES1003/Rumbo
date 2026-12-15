import Link from "next/link";
import { Badge, Button, Card, Select } from "@rumbo/ui";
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
    <Card className="mb-7">
      <div className="mb-3 flex items-start justify-between gap-4 max-md:flex-col">
        <div>
          <h2 className="m-0 mb-1.5">{copy.title}</h2>
          <p className="text-text-muted">{copy.description}</p>
        </div>
        <form action={syncAiModelsAction}>
          <Button variant="secondary" type="submit">{copy.sync}</Button>
        </form>
      </div>

      <p className="text-text-muted" style={{ fontSize: "0.85rem" }}>
        {lastSyncedAt ? copy.lastSync.replace("{date}", new Intl.DateTimeFormat("es", { dateStyle: "medium", timeStyle: "short" }).format(lastSyncedAt)) : copy.neverSynced}
        {!hasAdminKey && ` ${copy.syncNeedsKey}`}
      </p>

      {feedback && (
        <p className={feedback.kind === "error" || feedback.kind === "invalid" ? "m-0 rounded-control bg-danger/10 px-3 py-2.5 text-danger" : "text-text-muted"} role="status">
          {feedbackText(feedback)}
        </p>
      )}

      <form action={saveAiModelPreferencesAction} className="mb-7 mt-3 grid gap-[18px] rounded-panel border border-border bg-surface p-[clamp(22px,4vw,36px)]">
        <Select id="defaultModel" label={copy.defaultModel} name="defaultModel" defaultValue={preferences.defaultModel} required>
          {defaultOptions.map((modelId) => (
            <option key={modelId} value={modelId}>{modelId}{knownIds.has(modelId) ? "" : ` ${copy.unavailableSuffix}`}</option>
          ))}
        </Select>
        <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
          <Select id="fallback1" label={copy.fallback1} name="fallback1" defaultValue={preferences.fallbacks[0] ?? ""}>
            {fallbackOptions.map((modelId) => <option key={modelId || "none"} value={modelId}>{modelId || copy.none}</option>)}
          </Select>
          <Select id="fallback2" label={copy.fallback2} name="fallback2" defaultValue={preferences.fallbacks[1] ?? ""}>
            {fallbackOptions.map((modelId) => <option key={modelId || "none"} value={modelId}>{modelId || copy.none}</option>)}
          </Select>
        </div>
        {missing.length > 0 && <p className="m-0 rounded-control bg-danger/10 px-3 py-2.5 text-danger" role="alert">{copy.missingWarning}</p>}
        <div className="flex gap-3">
          <Button type="submit">{copy.save}</Button>
        </div>
      </form>

      <details style={{ marginTop: "16px" }}>
        <summary>{copy.catalogTitle.replace("{count}", String(catalog.length))}</summary>
        <ul className="m-0 mt-3 grid list-none gap-2 p-0">
          {catalog.map((model) => (
            <li key={model.modelId} className="flex flex-wrap items-center gap-2.5 rounded-[10px] border border-border px-3 py-2.5">
              <strong>{model.modelId}</strong>
              <Badge className={model.status === "available" ? undefined : "text-danger"}>{statusLabels[model.status]}</Badge>
              <span className="text-text-muted">{sourceLabels[model.source]}</span>
              {model.lastErrorCode && <span className="text-text-muted">{copy.lastError.replace("{code}", model.lastErrorCode)}</span>}
            </li>
          ))}
        </ul>
      </details>

      <p className="text-text-muted" style={{ fontSize: "0.85rem", marginTop: "12px" }}>
        {copy.keyHint} <Link className="font-bold text-primary-strong" href="/credentials">{copy.keyLink}</Link>
      </p>
    </Card>
  );
}
