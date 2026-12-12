"use client";

import type { AIProviderId } from "@rumbo/core";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LearnerProfileForm } from "./learner-profile-form";

interface OnboardingFormProps {
  readonly enabledProviders: readonly AIProviderId[];
}

export function OnboardingForm({ enabledProviders }: OnboardingFormProps) {
  const t = useTranslations("Onboarding");
  const router = useRouter();
  const [step, setStep] = useState<"profile" | "credential">("profile");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [provider, setProvider] = useState<AIProviderId>(
    enabledProviders[0] ?? "google",
  );
  const [key, setKey] = useState("");
  const [keySaved, setKeySaved] = useState(false);

  async function finish(mode: "ai" | "explore") {
    setPending(true);
    setError("");

    try {
      if (mode === "ai" && !keySaved) {
        const credentialResponse = await fetch("/api/credentials", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ provider, key }),
        });
        if (!credentialResponse.ok) {
          setError(
            credentialResponse.status === 422
              ? t("invalidKey")
              : credentialResponse.status === 503
                ? t("providerUnavailable")
                : t("keySaveFailed"),
          );
          return;
        }
        setKeySaved(true);
        setKey("");
      }

      const completionResponse = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      if (!completionResponse.ok) {
        setError(t("completionFailed"));
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError(t("requestFailed"));
    } finally {
      setPending(false);
    }
  }

  if (step === "profile") {
    return <LearnerProfileForm onSaved={() => setStep("credential")} />;
  }

  return (
    <section className="form-card" aria-labelledby="credential-title">
      <p className="eyebrow">{t("stepThree")}</p>
      <h1 className="form-title" id="credential-title">
        {t("credentialTitle")}
      </h1>
      <p className="form-description">{t("credentialDescription")}</p>
      {enabledProviders.length > 0 ? (
        <>
          <label className="form-label">
            {t("provider")}
            <select
              className="form-control"
              onChange={(event) => {
                const selected = enabledProviders.find(
                  (item) => item === event.target.value,
                );
                if (selected) setProvider(selected);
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
            {t("key")}
            <input
              autoComplete="off"
              className="form-control"
              onChange={(event) => setKey(event.target.value)}
              required={!keySaved}
              type="password"
              value={key}
            />
          </label>
        </>
      ) : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="form-actions">
        {enabledProviders.length > 0 ? (
          <button
            className="button button-primary"
            disabled={pending || (!keySaved && key.length < 8)}
            onClick={() => finish("ai")}
            type="button"
          >
            {pending ? t("saving") : t(keySaved ? "finishWithAI" : "saveKey")}
          </button>
        ) : null}
        <button
          className="button button-secondary"
          disabled={pending}
          onClick={() => finish("explore")}
          type="button"
        >
          {t("exploreWithoutAI")}
        </button>
      </div>
    </section>
  );
}
