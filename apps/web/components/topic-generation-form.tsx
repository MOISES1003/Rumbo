"use client";

import type { AIProviderId, TopicCreationMode } from "@rumbo/core";
import { aiProviderSchema, topicCreationModeSchema } from "@rumbo/core";
import { useTranslations } from "next-intl";
import type { ChangeEvent, Dispatch, FormEvent, SetStateAction } from "react";
import type { ModelOption } from "@/components/use-ai-models";

interface TopicGenerationFormProps {
  readonly enabledProviders: readonly AIProviderId[];
  readonly enabledTopicModes: readonly TopicCreationMode[];
  readonly mode: TopicCreationMode;
  readonly modeLocked: boolean;
  readonly setMode: Dispatch<SetStateAction<TopicCreationMode>>;
  readonly provider: AIProviderId;
  readonly setProvider: (provider: AIProviderId) => void;
  readonly models: readonly ModelOption[];
  readonly modelId: string;
  readonly setModelId: Dispatch<SetStateAction<string>>;
  readonly title: string;
  readonly setTitle: Dispatch<SetStateAction<string>>;
  readonly instructions: string;
  readonly setInstructions: Dispatch<SetStateAction<string>>;
  readonly sourceText: string;
  readonly setSourceText: Dispatch<SetStateAction<string>>;
  readonly file: File | null;
  readonly setFile: Dispatch<SetStateAction<File | null>>;
  readonly loadingModels: boolean;
  readonly pending: boolean;
  readonly error: string;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function TopicGenerationForm({
  enabledProviders,
  enabledTopicModes,
  mode,
  modeLocked,
  setMode,
  provider,
  setProvider,
  models,
  modelId,
  setModelId,
  title,
  setTitle,
  instructions,
  setInstructions,
  sourceText,
  setSourceText,
  file,
  setFile,
  loadingModels,
  pending,
  error,
  onSubmit,
}: TopicGenerationFormProps) {
  const t = useTranslations("Dashboard");

  function updateFile(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0] ?? null;
    setFile(selectedFile);
    if (selectedFile) setSourceText("");
  }

  return (
    <>
      <p className="form-description">{t("modelCostWarning")}</p>
      <form className="credential-form" onSubmit={onSubmit}>
        <label className="form-label">
          {t("topicCreationMode")}
          <select
            className="form-control"
            disabled={modeLocked}
            onChange={(event) => {
              const parsed = topicCreationModeSchema.safeParse(
                event.target.value,
              );
              if (parsed.success) setMode(parsed.data);
            }}
            value={mode}
          >
            {enabledTopicModes.map((item) => (
              <option key={item} value={item}>
                {t(`topicModes.${item}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="form-label">
          {t("topicTitle")}
          <input
            className="form-control"
            maxLength={120}
            onChange={(event) => setTitle(event.target.value)}
            required
            value={title}
          />
        </label>
        <label className="form-label">
          {t("topicInstructions")}
          <textarea
            className="form-control form-textarea"
            maxLength={1500}
            onChange={(event) => setInstructions(event.target.value)}
            value={instructions}
          />
        </label>
        {mode === "imported" ? (
          <>
            <label className="form-label">
              {t("syllabusFile")}
              <input
                accept=".pdf,.docx,.txt,.md"
                className="form-control"
                onChange={updateFile}
                type="file"
              />
            </label>
            <label className="form-label">
              {t("syllabusText")}
              <textarea
                className="form-control form-textarea"
                maxLength={60_000}
                onChange={(event) => {
                  setSourceText(event.target.value);
                  if (event.target.value) setFile(null);
                }}
                value={sourceText}
              />
            </label>
          </>
        ) : null}
        <label className="form-label">
          {t("provider")}
          <select
            className="form-control"
            onChange={(event) => {
              const parsed = aiProviderSchema.safeParse(event.target.value);
              if (parsed.success) setProvider(parsed.data);
            }}
            value={provider}
          >
            {enabledProviders.map((item) => (
              <option key={item} value={item}>
                {t(`providers.${item}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="form-label">
          {t("model")}
          <select
            className="form-control"
            disabled={loadingModels || models.length === 0}
            onChange={(event) => setModelId(event.target.value)}
            required
            value={modelId}
          >
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.label}
                {model.free ? ` · ${t("modelReportedFree")}` : ""}
              </option>
            ))}
          </select>
        </label>
        {loadingModels ? (
          <p className="form-description" role="status">
            {t("loadingModels")}
          </p>
        ) : null}
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button
          className="button button-primary"
          disabled={
            pending ||
            loadingModels ||
            !modelId ||
            (mode === "imported" && !sourceText.trim() && !file)
          }
          type="submit"
        >
          {pending ? t("generatingOutline") : t("generateOutline")}
        </button>
      </form>
    </>
  );
}
