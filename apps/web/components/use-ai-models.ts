"use client";

import type { AIProviderId } from "@rumbo/core";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { z } from "zod";

const modelsResponseSchema = z.object({
  models: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      free: z.boolean(),
    }),
  ),
});

export type ModelOption = z.infer<
  typeof modelsResponseSchema.shape.models.element
>;

export function useAIModels(
  provider: AIProviderId,
  enabledProviders: readonly AIProviderId[],
) {
  const t = useTranslations("Dashboard");
  const [models, setModels] = useState<ModelOption[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const activeProvider = enabledProviders.includes(provider)
      ? provider
      : enabledProviders[0];
    if (!activeProvider) {
      setModels([]);
      setLoadingModels(false);
      setError("");
      return;
    }

    let active = true;
    setLoadingModels(true);
    setModels([]);
    setError("");
    void fetch(`/api/ai/models?provider=${encodeURIComponent(activeProvider)}`)
      .then(async (response) => {
        const parsed = modelsResponseSchema.safeParse(await response.json());
        if (!response.ok || !parsed.success) {
          if (active) setError(t("modelsLoadFailed"));
          return;
        }
        if (active) setModels(parsed.data.models);
      })
      .catch(() => {
        if (active) setError(t("modelsLoadFailed"));
      })
      .finally(() => {
        if (active) setLoadingModels(false);
      });

    return () => {
      active = false;
    };
  }, [enabledProviders, provider, t]);

  return { error, loadingModels, models };
}
