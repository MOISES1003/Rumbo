import type { StudyModuleInput, StudyModuleRecord } from "@rumbo/core";

/**
 * Typed client for /api/study-modules*. Throws Error("UNAUTHENTICATED") on 401
 * so hooks/containers can redirect to /login (previous page behavior).
 */
async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 401) throw new Error("UNAUTHENTICATED");
  if (!response.ok) throw new Error("REQUEST_FAILED");
  return (await response.json()) as T;
}

export async function fetchStudyModules(): Promise<StudyModuleRecord[]> {
  return parseResponse(await fetch("/api/study-modules"));
}

export async function createStudyModule(input: StudyModuleInput): Promise<StudyModuleRecord> {
  return parseResponse(
    await fetch("/api/study-modules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
}

export async function updateStudyModule(id: string, input: StudyModuleInput): Promise<StudyModuleRecord> {
  return parseResponse(
    await fetch(`/api/study-modules/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
}

export async function archiveStudyModule(id: string): Promise<StudyModuleRecord> {
  return parseResponse(await fetch(`/api/study-modules/${id}`, { method: "PATCH" }));
}

export async function deleteStudyModule(id: string): Promise<void> {
  const response = await fetch(`/api/study-modules/${id}`, { method: "DELETE" });
  if (response.status === 401) throw new Error("UNAUTHENTICATED");
  if (!response.ok) throw new Error("REQUEST_FAILED");
}
