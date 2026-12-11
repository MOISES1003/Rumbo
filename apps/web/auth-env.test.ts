import { describe, expect, it } from "vitest";
import { parseAuthEnvironment } from "./auth-env";

describe("parseAuthEnvironment", () => {
  it("requires Google OAuth and Better Auth settings", () => {
    expect(() => parseAuthEnvironment({})).toThrow();
    expect(
      parseAuthEnvironment({
        GOOGLE_CLIENT_ID: "google-client-id",
        GOOGLE_CLIENT_SECRET: "google-client-secret",
        BETTER_AUTH_SECRET: "a-secure-secret-with-at-least-32-chars",
        BETTER_AUTH_URL: "http://localhost:3000",
      }).BETTER_AUTH_URL,
    ).toBe("http://localhost:3000");
  });
});
