import { describe, expect, it } from "vitest";
import { getGoogleProviderConfig } from "./auth-config";

describe("Google provider configuration", () => {
  it("is disabled when credentials are incomplete", () => {
    expect(getGoogleProviderConfig("client-id", undefined)).toBeUndefined();
  });

  it("returns a provider only when both credentials exist", () => {
    expect(getGoogleProviderConfig("client-id", "client-secret")).toEqual({
      clientId: "client-id",
      clientSecret: "client-secret",
    });
  });
});
