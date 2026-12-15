"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@rumbo/ui";
import { z } from "zod";
import messages from "../../../messages/es.json";

/** Flat form shape; the screen maps it to/from the core LearnerProfile (nested style). */
export interface ProfileFormValues {
  goal: string;
  workContext: string;
  level: "beginner" | "intermediate" | "advanced";
  language: "es" | "en";
  detailLevel: "concise" | "detailed";
  examples: boolean;
  tone: "neutral" | "friendly" | "professional";
  customRules: string;
  practiceCount: 5 | 10 | 20;
}

const profileFormSchema = z.object({
  goal: z.string().trim().min(1).max(1500),
  workContext: z.string().trim().min(1).max(1500),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  language: z.enum(["es", "en"]),
  detailLevel: z.enum(["concise", "detailed"]),
  examples: z.boolean(),
  tone: z.enum(["neutral", "friendly", "professional"]),
  customRules: z.string().max(5000),
  practiceCount: z.union([z.literal(5), z.literal(10), z.literal(20)]),
});

export function ProfileForm({
  initialValues,
  isSaving,
  errorText,
  feedbackText,
  onSubmit,
}: {
  initialValues: ProfileFormValues;
  isSaving: boolean;
  errorText?: string;
  feedbackText?: string;
  onSubmit: (values: ProfileFormValues) => void;
}) {
  const copy = messages.profile;
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: initialValues,
  });

  const form = watch();
  const preview = useMemo(
    () =>
      copy.preview
        .replace("{goal}", form.goal || "tu objetivo")
        .replace("{workContext}", form.workContext || "tu contexto")
        .replace("{level}", copy.levels[form.level])
        .replace("{detailLevel}", copy[form.detailLevel])
        .replace("{tone}", copy[form.tone]),
    [copy, form],
  );

  return (
    <main className="profile-page">
      <div className="profile-header">
        <Link className="brand" href="/dashboard">
          {messages.brand.name}
        </Link>
        <p className="muted">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="muted">{copy.description}</p>
      </div>
      <div className="profile-layout">
        <section className="profile-card" aria-label={copy.title}>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="field">
              <label htmlFor="goal">{copy.goal}</label>
              <textarea id="goal" maxLength={1500} {...register("goal")} />
              {errors.goal && (
                <p className="form-error" role="alert">
                  {errors.goal.message}
                </p>
              )}
            </div>
            <div className="field">
              <label htmlFor="work-context">{copy.workContext}</label>
              <textarea id="work-context" maxLength={1500} {...register("workContext")} />
              {errors.workContext && (
                <p className="form-error" role="alert">
                  {errors.workContext.message}
                </p>
              )}
            </div>
            <div className="profile-grid">
              <div className="field">
                <label htmlFor="level">{copy.level}</label>
                <select id="level" {...register("level")}>
                  <option value="beginner">{copy.levels.beginner}</option>
                  <option value="intermediate">{copy.levels.intermediate}</option>
                  <option value="advanced">{copy.levels.advanced}</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="language">{copy.language}</label>
                <select id="language" {...register("language")}>
                  <option value="es">{copy.spanish}</option>
                  <option value="en">{copy.english}</option>
                </select>
              </div>
            </div>
            <div className="profile-grid">
              <div className="field">
                <label htmlFor="detail-level">{copy.detailLevel}</label>
                <select id="detail-level" {...register("detailLevel")}>
                  <option value="concise">{copy.concise}</option>
                  <option value="detailed">{copy.detailed}</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="tone">{copy.tone}</label>
                <select id="tone" {...register("tone")}>
                  <option value="neutral">{copy.neutral}</option>
                  <option value="friendly">{copy.friendly}</option>
                  <option value="professional">{copy.professional}</option>
                </select>
              </div>
            </div>
            <label className="checkbox-field">
              <input type="checkbox" {...register("examples")} /> {copy.examples}
            </label>
            <div className="field">
              <label htmlFor="practice-count">{copy.practiceCount}</label>
              <select id="practice-count" {...register("practiceCount", { setValueAs: (value: string) => Number(value) })}>
                <option value="5">5</option>
                <option value="10">10</option>
                <option value="20">20</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="custom-rules">{copy.customRules}</label>
              <textarea id="custom-rules" {...register("customRules")} />
              <span className="muted">{copy.customRulesHelp}</span>
            </div>
            {errorText ? (
              <p className="form-error" role="alert">
                {errorText}
              </p>
            ) : null}
            {feedbackText ? (
              <p className="form-success" role="status">
                {feedbackText}
              </p>
            ) : null}
            <Button type="submit" disabled={isSaving}>
              {isSaving ? messages.auth.common.loading : copy.save}
            </Button>
          </form>
        </section>
        <aside className="preview-card" aria-labelledby="preview-title">
          <h2 id="preview-title">{copy.previewTitle}</h2>
          <p className="muted">{preview}</p>
        </aside>
      </div>
    </main>
  );
}
