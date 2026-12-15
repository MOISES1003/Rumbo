/** Public credential metadata as returned by /api/credentials (never the key itself). */
export interface PublicCredential {
  id: string;
  provider: "google";
  last4: string;
  status: "active" | "revoked" | "expired";
  lastCheckedAt: string | null;
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 401) throw new Error("UNAUTHENTICATED");
  if (!response.ok) throw new Error("REQUEST_FAILED");
  return (await response.json()) as T;
}

export async function fetchCredentials(): Promise<PublicCredential[]> {
  return parseResponse(await fetch("/api/credentials"));
}

export async function addCredential(key: string): Promise<PublicCredential> {
  return parseResponse(
    await fetch("/api/credentials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: "google", key }),
    }),
  );
}

export async function deleteCredential(id: string): Promise<void> {
  const response = await fetch(`/api/credentials/${id}`, { method: "DELETE" });
  if (response.status === 401) throw new Error("UNAUTHENTICATED");
  if (!response.ok) throw new Error("REQUEST_FAILED");
}
