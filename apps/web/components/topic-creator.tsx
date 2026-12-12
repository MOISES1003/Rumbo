"use client";

import type { AIProviderId, TopicCreationMode } from "@rumbo/core";
import { topicOutlineSchema } from "@rumbo/core";
import { useTranslations } from "next-intl";
import { type FormEvent, useEffect, useState } from "react";
import { z } from "zod";
import { TopicGenerationForm } from "@/components/topic-generation-form";
import { TopicOutlineEditor } from "@/components/topic-outline-editor";
import {
  type EditableTopicOutline,
  makeEditableOutline,
  toTopicOutline,
} from "@/components/topic-outline-types";
import { useAIModels } from "@/components/use-ai-models";

interface TopicCreatorProps {
  readonly enabledProviders: readonly AIProviderId[];
  readonly enabledTopicModes: readonly TopicCreationMode[];
  readonly moduleId: string;
  readonly onCreated: () => void;
}

const outlineResponseSchema = z.object({
  outline: topicOutlineSchema,
  sourceText: z.string().max(60_000).optional(),
  fileName: z.string().max(200).optional(),
});
const apiErrorSchema = z.object({ error: z.string() });

export function TopicCreator({
  enabledProviders,
  enabledTopicModes,
  moduleId,
  onCreated,
}: TopicCreatorProps) {
  const t = useTranslations("Dashboard");
  const [mode, setMode] = useState<TopicCreationMode>(
    enabledTopicModes[0] ?? "full",
  );
  const [provider, setProvider] = useState<AIProviderId>(
    enabledProviders[0] ?? "google",
  );
  const [modelId, setModelId] = useState("");
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [outline, setOutline] = useState<EditableTopicOutline | null>(null);
  const [importedText, setImportedText] = useState("");
  const [importedFileName, setImportedFileName] = useState("");
  const [pending, setPending] = useState(false);
  const [actionError, setActionError] = useState("");
  const {
    error: modelError,
    loadingModels,
    models,
  } = useAIModels(provider, enabledProviders);

  useEffect(() => {
    const firstMode = enabledTopicModes[0];
    if (firstMode && !enabledTopicModes.includes(mode)) setMode(firstMode);
  }, [enabledTopicModes, mode]);

  useEffect(() => {
    const firstProvider = enabledProviders[0];
    if (firstProvider && !enabledProviders.includes(provider)) {
      setProvider(firstProvider);
    }
  }, [enabledProviders, provider]);

  useEffect(() => {
    if (models.length > 0 && !models.some((model) => model.id === modelId)) {
      setModelId(models[0].id);
    }
  }, [modelId, models]);

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setActionError("");
    setOutline(null);
    setImportedText("");
    setImportedFileName("");
    try {
      const requestValues = { mode, provider, modelId, title, instructions };
      const response =
        mode === "imported" && file
          ? await (() => {
              const form = new FormData();
              Object.entries(requestValues).forEach(([key, value]) => {
                form.set(key, value);
              });
              form.set("file", file);
              return fetch(
                `/api/study-modules/${encodeURIComponent(moduleId)}/topics/outline`,
                { method: "POST", body: form },
              );
            })()
          : await fetch(
              `/api/study-modules/${encodeURIComponent(moduleId)}/topics/outline`,
              {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ ...requestValues, sourceText }),
              },
            );
      const responseBody: unknown = await response.json();
      const parsed = outlineResponseSchema.safeParse(responseBody);
      const apiError = apiErrorSchema.safeParse(responseBody);
      if (!response.ok || !parsed.success) {
        const generationLimitReached =
          response.status === 429 &&
          apiError.success &&
          apiError.data.error === "limit-reached";
        setActionError(
          response.status === 413
            ? t("fileTooLarge")
            : response.status === 429
              ? generationLimitReached
                ? t("generationLimitReached")
                : t("aiRateLimited")
              : response.status === 409
                ? t("aiKeyRequired")
                : t("outlineGenerationFailed"),
        );
        return;
      }
      if (
        mode === "imported" &&
        (!parsed.data.sourceText || !parsed.data.fileName)
      ) {
        setActionError(t("outlineGenerationFailed"));
        return;
      }
      setOutline(makeEditableOutline(parsed.data.outline));
      setImportedText(parsed.data.sourceText ?? "");
      setImportedFileName(parsed.data.fileName ?? "");
    } catch {
      setActionError(t("outlineGenerationFailed"));
    } finally {
      setPending(false);
    }
  }

  async function confirmOutline() {
    if (!outline) return;
    setPending(true);
    setActionError("");
    try {
      const response = await fetch(
        `/api/study-modules/${encodeURIComponent(moduleId)}/topics/confirm`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            mode,
            outline: toTopicOutline(outline),
            ...(mode === "imported"
              ? { sourceText: importedText, fileName: importedFileName }
              : {}),
          }),
        },
      );
      if (!response.ok) {
        setActionError(
          response.status === 400
            ? t("outlineInvalid")
            : t("outlineConfirmFailed"),
        );
        return;
      }
      onCreated();
    } catch {
      setActionError(t("outlineConfirmFailed"));
    } finally {
      setPending(false);
    }
  }

  const error = actionError || modelError;

  function updateProvider(nextProvider: AIProviderId) {
    setProvider(nextProvider);
    setActionError("");
  }

  return (
    <section className="topic-creator" aria-labelledby={`creator-${moduleId}`}>
      <h4 id={`creator-${moduleId}`}>{t("createTopicStructure")}</h4>
      {enabledTopicModes.length === 0 ? (
        <p className="form-error" role="alert">
          {t("noTopicModesEnabled")}
        </p>
      ) : enabledProviders.length === 0 ? (
        <p className="form-error" role="alert">
          {t("noProvidersEnabled")}
        </p>
      ) : (
        <>
          <TopicGenerationForm
            enabledProviders={enabledProviders}
            enabledTopicModes={enabledTopicModes}
            error={error}
            file={file}
            instructions={instructions}
            loadingModels={loadingModels}
            mode={mode}
            modeLocked={outline !== null}
            modelId={modelId}
            models={models}
            onSubmit={generate}
            pending={pending}
            provider={provider}
            setFile={setFile}
            setInstructions={setInstructions}
            setMode={setMode}
            setModelId={setModelId}
            setProvider={updateProvider}
            setSourceText={setSourceText}
            setTitle={setTitle}
            sourceText={sourceText}
            title={title}
          />
          {outline ? (
            <div className="outline-review">
              <h4>{t("reviewOutline")}</h4>
              <p className="form-description">
                {t("reviewOutlineDescription")}
              </p>
              <TopicOutlineEditor
                mode={mode}
                outline={outline}
                onChange={setOutline}
              />
              {error ? (
                <p className="form-error" role="alert">
                  {error}
                </p>
              ) : null}
              <button
                className="button button-primary"
                disabled={pending}
                onClick={() => void confirmOutline()}
                type="button"
              >
                {pending ? t("savingOutline") : t("confirmOutline")}
              </button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
