import { runAllLessonStages } from "@/lib/lesson-generation";

export async function POST(request: Request, context: { params: { topicId: string } }) {
  const { status, body } = await runAllLessonStages(request, context.params.topicId);
  return Response.json(body, { status });
}
