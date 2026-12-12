import { describe, expect, it, vi } from "vitest";
import { createStudyModule } from "./study-module-service";

const input = {
  title: "Architecture",
  description: "",
  objective: "",
  icon: "code",
  color: "primary",
} as const;

describe("createStudyModule", () => {
  it("passes the user's active-module limit to the persistence boundary", async () => {
    const module = { id: "module-id" };
    const createWithinActiveLimit = vi.fn().mockResolvedValue(module);

    const result = await createStudyModule(
      { createWithinActiveLimit },
      "user-id",
      input,
      20,
    );

    expect(createWithinActiveLimit).toHaveBeenCalledWith("user-id", input, 20);
    expect(result).toEqual({ ok: true, value: module });
  });

  it("returns an explicit error when the active-module limit is reached", async () => {
    const result = await createStudyModule(
      { createWithinActiveLimit: vi.fn().mockResolvedValue(null) },
      "user-id",
      input,
      1,
    );

    expect(result).toEqual({
      ok: false,
      error: { code: "module-limit-reached" },
    });
  });
});
