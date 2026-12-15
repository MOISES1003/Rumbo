"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button, ErrorState, Skeleton } from "@rumbo/ui";
import type { LessonStage } from "@rumbo/core";
import messages from "../../../messages/es.json";
import type { EvaluationSubmission } from "../api/lessons-api";
import { useRegenerateStage, useStudySession, useSubmitEvaluation } from "../hooks/use-study-session";
import { LessonStageNav, type LessonStageGroup } from "./lesson-stage-nav";
import { NotesView, ReadingView } from "./notes-view";
import { QuestionsView, type LessonQuestionView } from "./questions-view";

const ALL_STAGES: LessonStage[] = ["notes", "reading", "exercises", "review", "final_quiz"];

function questionsForStage(stage: LessonStage, content: unknown): LessonQuestionView[] {
  if (!content || typeof content !== "object") return [];
  const record = content as { exercises?: LessonQuestionView[]; questions?: LessonQuestionView[] };
  if (stage === "exercises") return record.exercises ?? [];
  if (stage === "review" || stage === "final_quiz") return record.questions ?? [];
  return [];
}

/**
 * Container for the study session (spec M6/M7): one cached generate-all load,
 * stage navigation from memory, per-stage regeneration and evaluation submit.
 */
export function StudySessionScreen({ topicId }: { topicId: string }) {
  const copy = messages.lessons;
  const sessionQuery = useStudySession(topicId);
  const regenerate = useRegenerateStage(topicId);
  const submitEvaluation = useSubmitEvaluation();

  const [stage, setStage] = useState<LessonStage>("notes");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<EvaluationSubmission | null>(null);

  const lessonsByStage = useMemo(() => {
    const loaded: Partial<Record<LessonStage, import("@rumbo/core").LessonStageRecord>> = {};
    if (sessionQuery.data) {
      for (const item of ALL_STAGES) {
        const stageResult = sessionQuery.data[item];
        if (stageResult?.ok) loaded[item] = stageResult.value;
      }
    }
    return loaded;
  }, [sessionQuery.data]);

  const allStagesFailed = Boolean(sessionQuery.data) && ALL_STAGES.every((item) => !sessionQuery.data?.[item]?.ok);
  const isBusy = sessionQuery.isLoading || regenerate.isPending;
  const record = lessonsByStage[stage];
  const content = record?.latestVersion?.content;
  const questions = questionsForStage(stage, content);
  const canSubmit = stage === "exercises" || stage === "final_quiz";
  const submitKind = stage === "final_quiz" ? "quiz" : "practice";

  const groups: LessonStageGroup[] = [
    { label: copy.learn, stages: ["notes", "reading"] },
    { label: copy.practice, stages: ["exercises", "review"] },
    { label: copy.evaluate, stages: ["final_quiz"] },
  ];

  function handleSelectStage(nextStage: LessonStage) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[Sesión de estudio] cambio de etapa sin consulta al endpoint stage=${nextStage}`);
    }
    setStage(nextStage);
    setResult(null);
    setAnswers({});
  }

  function handleSubmitEvaluation() {
    if (!canSubmit || questions.length === 0) return;
    submitEvaluation.mutate(
      {
        topicId,
        kind: submitKind,
        questions: questions.map((question) => ({
          id: question.id,
          type: question.type,
          statement: question.statement ?? question.text ?? "",
          text: question.text,
          options: question.options,
          expectedAnswer: question.expectedAnswer,
          explanation: question.explanation,
          concept: question.concept,
        })),
        answers: questions.map((question) => ({ questionId: question.id, response: answers[question.id] ?? "" })),
      },
      { onSuccess: (submission) => setResult(submission) },
    );
  }

  return (
    <main className="mx-auto w-full max-w-[900px] px-[clamp(20px,5vw,72px)] py-10 max-md:px-5 max-md:py-8">
      <Link className="font-bold tracking-[-0.02em] text-primary" href="/modules">
        {messages.brand.name}
      </Link>
      <p className="mt-6 text-[0.8rem] font-extrabold uppercase tracking-[0.08em] text-primary-strong">{copy.eyebrow}</p>
      <LessonStageNav
        groups={groups}
        activeStage={stage}
        stageLabels={{ notes: copy.notes, reading: copy.reading, exercises: copy.exercises, review: copy.review, final_quiz: copy.finalQuiz }}
        onSelect={handleSelectStage}
      />
      {isBusy ? (
        <section className="grid gap-[18px] rounded-panel border border-border bg-surface p-[clamp(22px,4vw,40px)]">
          <Skeleton label={copy.loading} height={220} />
        </section>
      ) : sessionQuery.isError || allStagesFailed ? (
        <section className="grid gap-[18px] rounded-panel border border-border bg-surface p-[clamp(22px,4vw,40px)]">
          <ErrorState
            message={sessionQuery.error instanceof Error && sessionQuery.error.message !== "REQUEST_FAILED" ? sessionQuery.error.message : copy.error}
            action={<Button onClick={() => void sessionQuery.refetch()}>{copy.regenerate}</Button>}
          />
        </section>
      ) : (
        <section className="grid gap-[18px] rounded-panel border border-border bg-surface p-[clamp(22px,4vw,40px)]">
          {!content && <p className="text-text-muted">{copy.empty}</p>}
          {stage === "notes" && content && <NotesView content={content as import("@rumbo/core").NotesContent} />}
          {stage === "reading" && content && (
            <ReadingView content={content as import("@rumbo/core").ReadingContent} glossaryTitle={copy.glossaryTitle} furtherTopicsTitle={copy.furtherTopicsTitle} />
          )}
          {(stage === "exercises" || stage === "review" || stage === "final_quiz") && questions.length > 0 && (
            <>
              <QuestionsView
                questions={questions}
                answers={answers}
                onAnswerChange={(questionId, response) => setAnswers((previous) => ({ ...previous, [questionId]: response }))}
              />
              {canSubmit && (
                <Button disabled={submitEvaluation.isPending} onClick={handleSubmitEvaluation}>
                  {copy.submit}
                </Button>
              )}
            </>
          )}
          {submitEvaluation.isError && (
            <p className="m-0 rounded-control bg-danger/10 px-3 py-2.5 text-danger" role="alert">
              {copy.error}
            </p>
          )}
          {result && (
            <div className={result.attempt.passed ? "m-0 rounded-control bg-success/10 px-3 py-2.5 text-success" : "m-0 rounded-control bg-danger/10 px-3 py-2.5 text-danger"}>
              <strong>
                {result.attempt.passed ? copy.approved : copy.failed} {result.attempt.score}%
              </strong>
              <p>
                {result.attempt.passed
                  ? result.nextTopic
                    ? `${copy.nextTopic}: ${result.nextTopic.title}`
                    : copy.noNextTopic
                  : `${copy.failedConcepts}: ${result.attempt.failedConcepts.join(", ") || copy.reviewAgain}`}
              </p>
              {!result.attempt.passed && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setStage("notes");
                    regenerate.mutate({ stage: "notes", focus: result.attempt.failedConcepts });
                  }}
                >
                  {copy.reinforcement}
                </Button>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
