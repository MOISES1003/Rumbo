import { runLessonStage } from "@/lib/lesson-generation";

export async function GET(request: Request, context: { params: { topicId: string; stage: string } }) {
  const { status, body } = await runLessonStage(request, context.params.topicId, context.params.stage, { force: false });
  return Response.json(body, { status });
}

export async function POST(request: Request, context: { params: { topicId: string; stage: string } }) {
  const requestBody = (await request.json().catch(() => ({}))) as { focus?: string[] };
  const focus = Array.isArray(requestBody.focus) ? requestBody.focus : undefined;
  const { status, body } = await runLessonStage(request, context.params.topicId, context.params.stage, { force: true, focus });
  return Response.json(body, { status });
}
