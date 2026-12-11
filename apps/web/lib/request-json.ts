export type RequestJson =
  | { readonly ok: true; readonly value: unknown }
  | { readonly ok: false };

export async function readRequestJson(request: Request): Promise<RequestJson> {
  try {
    return { ok: true, value: await request.json() };
  } catch (error) {
    if (error instanceof SyntaxError) return { ok: false };
    throw error;
  }
}
