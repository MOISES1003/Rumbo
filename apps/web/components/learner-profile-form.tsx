"use client";

import type { LearnerProfile } from "@rumbo/core";
import { useTranslations } from "next-intl";
import { type FormEvent, useState } from "react";
import { LearnerProfilePreview } from "./learner-profile-preview";

interface LearnerProfileFormProps {
  readonly initialProfile?: LearnerProfile;
  readonly onSaved?: () => void;
}

const EMPTY_PROFILE: LearnerProfile = {
  goal: "",
  workContext: "",
  level: "beginner",
  language: "es",
  style: { detail: "detailed", manyExamples: true, tone: "" },
  customRules: [],
  practiceExerciseCount: 10,
};

export function LearnerProfileForm({
  initialProfile,
  onSaved,
}: LearnerProfileFormProps) {
  const t = useTranslations("Onboarding");
  const [profile, setProfile] = useState(initialProfile ?? EMPTY_PROFILE);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");

    try {
      const response = await fetch("/api/onboarding/profile", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (!response.ok) {
        setError(t("profileSaveFailed"));
        return;
      }

      if (onSaved) {
        onSaved();
      } else {
        setSaved(true);
      }
    } catch {
      setError(t("requestFailed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      className="form-card"
      onChange={() => {
        setSaved(false);
        setError("");
      }}
      onSubmit={saveProfile}
    >
      <p className="eyebrow">
        {initialProfile ? t("profileEditEyebrow") : t("stepTwo")}
      </p>
      <h1 className="form-title">
        {initialProfile ? t("profileEditTitle") : t("profileTitle")}
      </h1>
      <label className="form-label">
        {t("goal")}
        <textarea
          className="form-control form-textarea"
          maxLength={1500}
          onChange={(event) =>
            setProfile((current) => ({ ...current, goal: event.target.value }))
          }
          required
          value={profile.goal}
        />
        <span className="form-description">
          {t("goalLength", { count: profile.goal.length, max: 1500 })}
        </span>
      </label>
      <label className="form-label">
        {t("workContext")}
        <textarea
          className="form-control form-textarea"
          maxLength={500}
          onChange={(event) =>
            setProfile((current) => ({
              ...current,
              workContext: event.target.value,
            }))
          }
          value={profile.workContext}
        />
      </label>
      <label className="form-label">
        {t("level")}
        <select
          className="form-control"
          onChange={(event) =>
            setProfile((current) => ({ ...current, level: event.target.value }))
          }
          value={profile.level}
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
          onChange={(event) =>
            setProfile((current) => ({
              ...current,
              language: event.target.value,
            }))
          }
          value={profile.language}
        >
          <option value="es">{t("languages.es")}</option>
          <option value="en">{t("languages.en")}</option>
        </select>
      </label>
      <fieldset className="form-fieldset">
        <legend className="form-legend">{t("detail")}</legend>
        <label className="inline-field">
          <input
            checked={profile.style.detail === "concise"}
            className="form-check"
            name="detail"
            onChange={() =>
              setProfile((current) => ({
                ...current,
                style: { ...current.style, detail: "concise" },
              }))
            }
            type="radio"
          />
          {t("concise")}
        </label>
        <label className="inline-field">
          <input
            checked={profile.style.detail === "detailed"}
            className="form-check"
            name="detail"
            onChange={() =>
              setProfile((current) => ({
                ...current,
                style: { ...current.style, detail: "detailed" },
              }))
            }
            type="radio"
          />
          {t("detailed")}
        </label>
      </fieldset>
      <label className="inline-field">
        <input
          checked={profile.style.manyExamples}
          className="form-check"
          onChange={(event) =>
            setProfile((current) => ({
              ...current,
              style: { ...current.style, manyExamples: event.target.checked },
            }))
          }
          type="checkbox"
        />
        {t("manyExamples")}
      </label>
      <label className="form-label">
        {t("tone")}
        <input
          className="form-control"
          maxLength={120}
          onChange={(event) =>
            setProfile((current) => ({
              ...current,
              style: { ...current.style, tone: event.target.value },
            }))
          }
          value={profile.style.tone}
        />
      </label>
      <label className="form-label">
        {t("customRules")}
        <textarea
          className="form-control form-textarea"
          onChange={(event) =>
            setProfile((current) => ({
              ...current,
              customRules: event.target.value
                .split("\n")
                .map((rule) => rule.trim())
                .filter(Boolean),
            }))
          }
          placeholder={t("customRulesHint")}
          value={profile.customRules.join("\n")}
        />
      </label>
      <label className="form-label">
        {t("exerciseCount")}
        <select
          className="form-control"
          onChange={(event) => {
            const count = Number(event.target.value);
            if (count === 5 || count === 10 || count === 20) {
              setProfile((current) => ({
                ...current,
                practiceExerciseCount: count,
              }));
            }
          }}
          value={profile.practiceExerciseCount}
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
      {saved ? (
        <p className="form-description" role="status">
          {t("profileSaved")}
        </p>
      ) : null}
      <button
        className="button button-primary"
        disabled={pending}
        type="submit"
      >
        {pending
          ? t("saving")
          : initialProfile
            ? t("saveProfile")
            : t("continue")}
      </button>
      <LearnerProfilePreview profile={profile} />
    </form>
  );
}
