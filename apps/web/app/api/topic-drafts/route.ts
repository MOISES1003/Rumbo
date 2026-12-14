import { createTopicService } from "@rumbo/core";
import { auth } from "@/lib/auth";
import { createTopicRepository } from "@/lib/topics";
import { extractSyllabusText, proposalItemsFromText } from "@/lib/syllabus-extraction";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session || session.user.status === "suspended") return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const contentType = request.headers.get("content-type") ?? "";
  let body: { moduleId: string; mode: "full" | "quick" | "syllabus"; title: string; level?: "beginner" | "intermediate" | "advanced"; sourceText?: string; sourceName?: string; sourceMime?: string; items: string[] };
  try {
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const mode = String(form.get("mode") ?? "full") as "full" | "quick" | "syllabus";
      const title = String(form.get("title") ?? "").trim();
      const fileValue = form.get("file");
      const sourceText = fileValue instanceof File ? await extractSyllabusText(fileValue) : String(form.get("sourceText") ?? "").trim();
      body = { moduleId: String(form.get("moduleId") ?? ""), mode, title, level: String(form.get("level") ?? "") as "beginner" | "intermediate" | "advanced", sourceText, sourceName: fileValue instanceof File ? fileValue.name : undefined, sourceMime: fileValue instanceof File ? fileValue.type : undefined, items: proposalItemsFromText(sourceText, title, mode) };
    } else {
      body = await request.json() as typeof body;
    }
  } catch (error) {
    const code = error instanceof Error ? error.message : "INVALID_FILE";
    return Response.json({ error: code }, { status: 400 });
  }
  const result = await createTopicService(createTopicRepository()).createDraftForUser(session.user.id, body);
  return result.ok ? Response.json(result.value, { status: 201 }) : Response.json({ error: result.error.code, message: result.error.message }, { status: result.error.code === "NOT_FOUND" ? 404 : 400 });
}
