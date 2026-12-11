import { describe, expect, it } from "vitest";
import { assertDevelopmentSeedEnvironment } from "./seed-environment";

describe("assertDevelopmentSeedEnvironment", () => {
  it("allows explicit development mode", () => {
    expect(() =>
      assertDevelopmentSeedEnvironment({
        APP_ENV: "development",
        NODE_ENV: "development",
      }),
    ).not.toThrow();
  });

  it("rejects production or unspecified environments", () => {
    expect(() =>
      assertDevelopmentSeedEnvironment({
        APP_ENV: "development",
        NODE_ENV: "production",
      }),
    ).toThrow("Database seed is restricted to APP_ENV=development.");
    expect(() => assertDevelopmentSeedEnvironment({})).toThrow(
      "Database seed is restricted to APP_ENV=development.",
    );
  });
});
