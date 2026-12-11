"use client";

import type { AIProviderId } from "@rumbo/core";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";

interface OnboardingFormProps {
  readonly enabledProviders: readonly AIProviderId[];
}

export function OnboardingForm({ enabledProviders }: OnboardingFormProps) {
  const t = useTranslations("Onboarding");
  const router = useRouter();
  const [step, setStep] = useState<"profile" | "credential">("profile");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [goal, setGoal] = useState("");
  const [workContext, setWorkContext] = useState("");
  const [level, setLevel] = useState("beginner");
  const [language, setLanguage] = useState("es");
  const [detail, setDetail] = useState<"concise" | "detailed">("detailed");
  const [manyExamples, setManyExamples] = useState(true);
  const [tone, setTone] = useState("");
  const [customRules, setCustomRules] = useState("");
  const [exerciseCount, setExerciseCount] = useState<5 | 10 | 20>(10);
  const [provider, setProvider] = useState<AIProviderId>(
    enabledProviders[0] ?? "google",
  );
  const [key, setKey] = useState("");
  const [keySaved, setKeySaved] = useState(false);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");

    try {
      const response = await fetch("/api/onboarding/profile", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          goal,
          workContext,
          level,
          language,
          style: { detail, manyExamples, tone },
          customRules: customRules
            .split("\n")
            .map((rule) => rule.trim())
            .filter(Boolean),
          practiceExerciseCount: exerciseCount,
        }),
      });
      if (!response.ok) {
        setError(t("profileSaveFailed"));
        return;
      }
      setStep("credential");
    } catch {
      setError(t("requestFailed"));
    } finally {
      setPending(false);
    }
  }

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
    return (
      <form className="form-card" onSubmit={saveProfile}>
        <p className="eyebrow">{t("stepTwo")}</p>
        <h1 className="form-title">{t("profileTitle")}</h1>
        <label className="form-label">
          {t("goal")}
          <textarea
            className="form-control form-textarea"
            maxLength={500}
            onChange={(event) => setGoal(event.target.value)}
            required
            value={goal}
          />
        </label>
        <label className="form-label">
          {t("workContext")}
          <textarea
            className="form-control form-textarea"
            maxLength={500}
            onChange={(event) => setWorkContext(event.target.value)}
            value={workContext}
          />
        </label>
        <label className="form-label">
          {t("level")}
          <select
            className="form-control"
            onChange={(event) => setLevel(event.target.value)}
            value={level}
          >
            <option value="beginner">{t("levels.beginner")}</option>
            <option value="intermediate">{t("levels.intermediate")}</option>
            <option value="advanced">{t("levels.advanced")}</option>
          </select>
        </label>
        <label className="form-label">
          {t("language")}
          <select
            className="form-control"
            onChange={(event) => setLanguage(event.target.value)}
            value={language}
          >
            <option value="es">{t("languages.es")}</option>
            <option value="en">{t("languages.en")}</option>
          </select>
        </label>
        <fieldset className="form-fieldset">
          <legend className="form-legend">{t("detail")}</legend>
          <label className="inline-field">
            <input
              checked={detail === "concise"}
              className="form-check"
              name="detail"
              onChange={() => setDetail("concise")}
              type="radio"
            />
            {t("concise")}
          </label>
          <label className="inline-field">
            <input
              checked={detail === "detailed"}
              className="form-check"
              name="detail"
              onChange={() => setDetail("detailed")}
              type="radio"
            />
            {t("detailed")}
          </label>
        </fieldset>
        <label className="inline-field">
          <input
            checked={manyExamples}
            className="form-check"
            onChange={(event) => setManyExamples(event.target.checked)}
            type="checkbox"
          />
          {t("manyExamples")}
        </label>
        <label className="form-label">
          {t("tone")}
          <input
            className="form-control"
            maxLength={120}
            onChange={(event) => setTone(event.target.value)}
            value={tone}
          />
        </label>
        <label className="form-label">
          {t("customRules")}
          <textarea
            className="form-control form-textarea"
            onChange={(event) => setCustomRules(event.target.value)}
            placeholder={t("customRulesHint")}
            value={customRules}
          />
        </label>
        <label className="form-label">
          {t("exerciseCount")}
          <select
            className="form-control"
            onChange={(event) => {
              const count = Number(event.target.value);
              if (count === 5 || count === 10 || count === 20) {
                setExerciseCount(count);
              }
            }}
            value={exerciseCount}
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
          </select>
        </label>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <button
          className="button button-primary"
          disabled={pending}
          type="submit"
        >
          {pending ? t("saving") : t("continue")}
        </button>
      </form>
    );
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
