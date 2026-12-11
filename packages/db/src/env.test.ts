import { describe, expect, it } from "vitest";
import { parseDatabaseEnv } from "./env";

describe("parseDatabaseEnv", () => {
  it("accepts PostgreSQL connection URLs", () => {
    const result = parseDatabaseEnv({
      DATABASE_URL: "postgresql://user:password@localhost:5432/rumbo",
    });

    expect(result.DATABASE_URL).toBe(
      "postgresql://user:password@localhost:5432/rumbo",
    );
  });

  it("rejects a missing or non-PostgreSQL URL", () => {
    expect(() => parseDatabaseEnv({})).toThrow();
    expect(() =>
      parseDatabaseEnv({ DATABASE_URL: "https://example.com" }),
    ).toThrow();
  });
});
