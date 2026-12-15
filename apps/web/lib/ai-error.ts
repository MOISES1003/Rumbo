import type { ProviderError } from "@rumbo/ai";

const RETRYABLE = new Set(["UNAVAILABLE", "RATE_LIMIT"]);

/**
 * Maps a gateway failure to an HTTP response. Provider overload (503) and model
 * deprecation are server-side conditions the user cannot fix, so they must not
 * look like a malformed request.
 */
export function providerErrorResponse(error: ProviderError): Response {
  if (RETRYABLE.has(error.code)) {
    return Response.json({ error: error.code, message: error.message }, { status: 503, headers: { "Retry-After": "30" } });
  }
  if (error.code === "MODEL_NOT_FOUND") {
    return Response.json({ error: error.code, message: error.message }, { status: 503 });
  }
  // The provider answered, but with a payload we cannot use. It is an upstream
  // failure (502), not a bad request from the user.
  if (error.code === "INVALID_OUTPUT") {
    return Response.json({ error: error.code, message: error.message }, { status: 502 });
  }
  return Response.json({ error: error.code, message: error.message }, { status: 400 });
}
