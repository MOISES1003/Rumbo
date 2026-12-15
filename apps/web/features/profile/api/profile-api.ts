import type { LearnerProfile, LearnerProfileRecord } from "@rumbo/core/client";

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 401) throw new Error("UNAUTHENTICATED");
  if (!response.ok) throw new Error("REQUEST_FAILED");
  return (await response.json()) as T;
}

export async function fetchProfile(): Promise<LearnerProfileRecord> {
  return parseResponse(await fetch("/api/profile"));
}

export async function saveProfile(input: LearnerProfile): Promise<LearnerProfileRecord> {
  return parseResponse(
    await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }),
  );
}
