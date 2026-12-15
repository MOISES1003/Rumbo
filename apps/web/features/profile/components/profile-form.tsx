"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { Button, Select, Textarea } from "@rumbo/ui";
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
    <main className="mx-auto w-full max-w-[1180px] px-[clamp(20px,5vw,72px)] py-10 max-md:px-5 max-md:py-8">
      <div className="mb-7">
        <Link className="font-bold tracking-[-0.02em] text-primary" href="/dashboard">
          {messages.brand.name}
        </Link>
        <p className="text-text-muted">{copy.eyebrow}</p>
        <h1 className="m-0 my-2 text-[clamp(2rem,5vw,3rem)] tracking-[-0.04em]">{copy.title}</h1>
        <p className="text-text-muted">{copy.description}</p>
      </div>
      <div className="grid items-start gap-6 [grid-template-columns:minmax(0,1.4fr)_minmax(260px,0.6fr)] max-md:grid-cols-1">
        <section className="rounded-panel border border-border bg-surface p-[clamp(22px,4vw,36px)]" aria-label={copy.title}>
          <form className="grid gap-[18px]" onSubmit={handleSubmit(onSubmit)} noValidate>
            <Textarea id="goal" label={copy.goal} maxLength={1500} error={errors.goal?.message} {...register("goal")} />
            <Textarea id="work-context" label={copy.workContext} maxLength={1500} error={errors.workContext?.message} {...register("workContext")} />
            <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
              <Select id="level" label={copy.level} {...register("level")}>
                <option value="beginner">{copy.levels.beginner}</option>
                <option value="intermediate">{copy.levels.intermediate}</option>
                <option value="advanced">{copy.levels.advanced}</option>
              </Select>
              <Select id="language" label={copy.language} {...register("language")}>
                <option value="es">{copy.spanish}</option>
                <option value="en">{copy.english}</option>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
              <Select id="detail-level" label={copy.detailLevel} {...register("detailLevel")}>
                <option value="concise">{copy.concise}</option>
                <option value="detailed">{copy.detailed}</option>
              </Select>
              <Select id="tone" label={copy.tone} {...register("tone")}>
                <option value="neutral">{copy.neutral}</option>
                <option value="friendly">{copy.friendly}</option>
                <option value="professional">{copy.professional}</option>
              </Select>
            </div>
            <label className="flex min-h-11 items-center gap-2">
              <input type="checkbox" {...register("examples")} /> {copy.examples}
            </label>
            <Select id="practice-count" label={copy.practiceCount} {...register("practiceCount", { setValueAs: (value: string) => Number(value) })}>
              <option value="5">5</option>
              <option value="10">10</option>
              <option value="20">20</option>
            </Select>
            <Textarea id="custom-rules" label={copy.customRules} help={copy.customRulesHelp} {...register("customRules")} />
            {errorText ? (
              <p className="m-0 rounded-control bg-danger/10 px-3 py-2.5 text-danger" role="alert">
                {errorText}
              </p>
            ) : null}
            {feedbackText ? (
              <p className="m-0 rounded-control bg-success/10 px-3 py-2.5 text-success" role="status">
                {feedbackText}
              </p>
            ) : null}
            <Button type="submit" disabled={isSaving}>
              {isSaving ? messages.auth.common.loading : copy.save}
            </Button>
          </form>
        </section>
        <aside className="sticky top-6 rounded-panel border border-border bg-surface p-[clamp(22px,4vw,36px)] max-md:static" aria-labelledby="preview-title">
          <h2 id="preview-title">{copy.previewTitle}</h2>
          <p className="text-text-muted">{preview}</p>
        </aside>
      </div>
    </main>
  );
}
