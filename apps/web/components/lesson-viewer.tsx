"use client";

import {
  type AIProviderId,
  type exercisesContentSchema,
  lessonContentSchemas,
  lessonStageSchema,
} from "@rumbo/core";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { useAIModels } from "@/components/use-ai-models";

interface LessonViewerProps {
  readonly enabledProviders: readonly AIProviderId[];
  readonly moduleId: string;
  readonly topicId: string;
  readonly topicTitle: string;
}

export function LessonViewer({
  enabledProviders,
  moduleId,
  topicId,
  topicTitle,
}: LessonViewerProps) {
  const t = useTranslations("Dashboard");
  const [provider, setProvider] = useState<AIProviderId>(
    enabledProviders[0] ?? "google",
  );
  const [modelId, setModelId] = useState("");
  const [stage, setStage] = useState("notes");
  const [lesson, setLesson] = useState<unknown>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const abortController = useRef<AbortController | null>(null);
  const { models, loadingModels } = useAIModels(provider, enabledProviders);

  useEffect(() => {
    if (models[0] && !models.some((model) => model.id === modelId)) {
      setModelId(models[0].id);
    }
  }, [modelId, models]);

  async function loadLesson(regenerate = false) {
    const parsedStage = lessonStageSchema.safeParse(stage);
    if (!parsedStage.success || !modelId) return;
    setPending(true);
    setError("");
    abortController.current = new AbortController();
    try {
      const response = await fetch(
        `/api/study-modules/${encodeURIComponent(moduleId)}/topics/${encodeURIComponent(topicId)}/lessons/${parsedStage.data}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ provider, modelId, regenerate }),
          signal: abortController.current.signal,
        },
      );
      const body: unknown = await response.json();
      const responseSchema = z.object({
        lesson: z.object({ content: z.unknown() }),
      });
      const responseBody = responseSchema.safeParse(body);
      const contentSchema = responseBody.success
        ? lessonContentSchemas[parsedStage.data]
        : null;
      const parsedContent =
        responseBody.success && contentSchema
          ? contentSchema.safeParse(responseBody.data.lesson.content)
          : null;
      if (!response.ok || !parsedContent?.success) {
        setError(t("lessonLoadFailed"));
        return;
      }
      setLesson(parsedContent.data);
    } catch {
      setError(t("lessonLoadFailed"));
    } finally {
      setPending(false);
      abortController.current = null;
    }
  }

  return (
    <section className="lesson-viewer" aria-labelledby={`lesson-${topicId}`}>
      <h4 id={`lesson-${topicId}`}>
        {t("lessonTitle", { topic: topicTitle })}
      </h4>
      <div className="form-actions">
        <select
          className="form-control"
          onChange={(event) => setStage(event.target.value)}
          value={stage}
        >
          <optgroup label={t("lessonGroups.learn")}>
            <option value="notes">{t("lessonStages.notes")}</option>
            <option value="reading">{t("lessonStages.reading")}</option>
          </optgroup>
          <optgroup label={t("lessonGroups.practice")}>
            <option value="exercises">{t("lessonStages.exercises")}</option>
            <option value="review">{t("lessonStages.review")}</option>
          </optgroup>
        </select>
        <select
          className="form-control"
          onChange={(event) => setProvider(event.target.value as AIProviderId)}
          value={provider}
        >
          {enabledProviders.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          className="form-control"
          disabled={loadingModels}
          onChange={(event) => setModelId(event.target.value)}
          value={modelId}
        >
          {models.map((model) => (
            <option key={model.id} value={model.id}>
              {model.label}
            </option>
          ))}
        </select>
      </div>
      <div className="form-actions">
        <button
          className="button button-primary"
          disabled={pending || !modelId}
          onClick={() => void loadLesson()}
          type="button"
        >
          {pending ? t("loadingLesson") : t("openLesson")}
        </button>
        {pending ? (
          <button
            className="button button-secondary"
            onClick={() => abortController.current?.abort()}
            type="button"
          >
            {t("cancelLesson")}
          </button>
        ) : null}
        {lesson ? (
          <button
            className="button button-secondary"
            disabled={pending}
            onClick={() => void loadLesson(true)}
            type="button"
          >
            {t("regenerateLesson")}
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {lesson ? <LessonContent content={lesson} stage={stage} /> : null}
    </section>
  );
}

function LessonContent({
  content,
  stage,
}: {
  readonly content: unknown;
  readonly stage: string;
}) {
  if (stage === "notes") {
    const notes = content as z.infer<typeof lessonContentSchemas.notes>;
    return (
      <div className="lesson-content">
        <h5>{notes.title}</h5>
        <ul>
          {notes.keyPoints.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        {notes.sections.map((section) => (
          <section key={section.title}>
            <h6>{section.title}</h6>
            <p>{section.content}</p>
          </section>
        ))}
        <p>
          <strong>{notes.summary}</strong>
        </p>
      </div>
    );
  }
  if (stage === "reading") {
    const reading = content as z.infer<typeof lessonContentSchemas.reading>;
    return (
      <div className="lesson-content">
        <p className="lesson-markdown">{reading.markdown}</p>
        {reading.glossary.length ? (
          <dl>
            {reading.glossary.map((item) => (
              <div key={item.term}>
                <dt>{item.term}</dt>
                <dd>{item.definition}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    );
  }
  if (stage === "exercises") {
    const exercises = content as z.infer<typeof exercisesContentSchema>;
    return (
      <div className="lesson-content">
        {exercises.exercises.map((exercise) => (
          <article key={exercise.id}>
            <h5>{exercise.statement}</h5>
            {exercise.options ? (
              <ul>
                {exercise.options.map((option) => (
                  <li key={option}>{option}</li>
                ))}
              </ul>
            ) : null}
            <p>{exercise.hint}</p>
          </article>
        ))}
      </div>
    );
  }
  const review = content as z.infer<typeof lessonContentSchemas.review>;
  return (
    <div className="lesson-content">
      {review.questions.map((question) => (
        <article key={question.id}>
          <h5>{question.question}</h5>
          <p>{question.explanation}</p>
        </article>
      ))}
    </div>
  );
}
