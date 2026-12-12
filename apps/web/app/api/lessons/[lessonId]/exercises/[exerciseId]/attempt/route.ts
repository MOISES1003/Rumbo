import {
  evaluateObjectiveExercise,
  exerciseAnswerSchema,
  exercisesContentSchema,
} from "@rumbo/core";
import { db } from "@rumbo/db";
import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import { readRequestJson } from "@/lib/request-json";

interface RouteContext {
  readonly params: Promise<{
    readonly lessonId: string;
    readonly exerciseId: string;
  }>;
}

export async function POST(request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { lessonId, exerciseId } = await context.params;
  if (!z.string().uuid().safeParse(lessonId).success)
    return Response.json({ error: "invalid-lesson-id" }, { status: 400 });

  const body = await readRequestJson(request);
  if (!body.ok)
    return Response.json({ error: "invalid-json" }, { status: 400 });
  const parsed = exerciseAnswerSchema.safeParse(body.value);
  if (!parsed.success)
    return Response.json({ error: "invalid-answer" }, { status: 400 });

  const lesson = await db.lesson.findFirst({
    where: {
      id: lessonId,
      status: "ready",
      stage: "exercises",
      topic: { module: { userId: user.id } },
    },
    select: { id: true, content: true },
  });
  if (!lesson)
    return Response.json({ error: "lesson-not-found" }, { status: 404 });
  const content = exercisesContentSchema.safeParse(lesson.content);
  const exercise = content.success
    ? content.data.exercises.find((item) => item.id === exerciseId)
    : null;
  if (!exercise)
    return Response.json({ error: "exercise-not-found" }, { status: 404 });

  const evaluation = evaluateObjectiveExercise(exercise, parsed.data.answer);
  if (!evaluation.ok)
    return Response.json({ error: evaluation.error.code }, { status: 409 });
  const attempt = await db.exerciseAttempt.create({
    data: {
      userId: user.id,
      lessonId,
      exerciseId,
      answer: parsed.data.answer,
      isCorrect: evaluation.value.isCorrect,
      feedback: {
        text: evaluation.value.feedback,
        concept: evaluation.value.concept,
      },
    },
    select: { id: true, isCorrect: true, feedback: true, createdAt: true },
  });
  return Response.json({ attempt }, { status: 201 });
}
