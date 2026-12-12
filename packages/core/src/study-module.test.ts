import { describe, expect, it } from "vitest";
import {
  calculateModuleProgress,
  startStudyTopic,
  studyModuleSchema,
  validateTopicOutlineForMode,
} from "./study-module";

const settings = { generatedSubtopics: { minimum: 3, maximum: 12 } };
const topic = (title: string) => ({
  title,
  description: "",
  instructions: "",
});

describe("studyModuleSchema", () => {
  it("accepts module data using the design token names", () => {
    expect(
      studyModuleSchema.safeParse({
        title: "Arquitectura de software",
        description: "",
        objective: "Aprender principios de diseño",
        icon: "code",
        color: "primary",
      }).success,
    ).toBe(true);
  });

  it("rejects empty or oversized titles", () => {
    expect(
      studyModuleSchema.safeParse({
        title: " ",
        description: "",
        objective: "",
        icon: "book",
        color: "primary",
      }).success,
    ).toBe(false);
    expect(
      studyModuleSchema.safeParse({
        title: "x".repeat(121),
        description: "",
        objective: "",
        icon: "book",
        color: "primary",
      }).success,
    ).toBe(false);
  });
});

describe("validateTopicOutlineForMode", () => {
  it("enforces configured full-outline subtopic bounds", () => {
    expect(
      validateTopicOutlineForMode(
        {
          topics: [
            { ...topic("Arquitectura"), subtopics: [topic("1"), topic("2")] },
          ],
        },
        "full",
        settings,
      ).ok,
    ).toBe(false);
    expect(
      validateTopicOutlineForMode(
        {
          topics: [
            {
              ...topic("Arquitectura"),
              subtopics: [topic("1"), topic("2"), topic("3")],
            },
          ],
        },
        "full",
        settings,
      ).ok,
    ).toBe(true);
  });

  it("limits quick learning to three subtopics and validates imported roots", () => {
    expect(
      validateTopicOutlineForMode(
        {
          topics: [
            {
              ...topic("Fundamentos"),
              subtopics: [topic("1"), topic("2"), topic("3"), topic("4")],
            },
          ],
        },
        "quick",
        settings,
      ).ok,
    ).toBe(false);
    expect(
      validateTopicOutlineForMode(
        { topics: [{ ...topic("Tema"), subtopics: [] }] },
        "imported",
        settings,
      ).ok,
    ).toBe(false);
  });

  it("allows imported outlines to preserve independent general-topic branches", () => {
    expect(
      validateTopicOutlineForMode(
        {
          topics: [
            { ...topic("Rama A"), subtopics: [topic("A.1")] },
            { ...topic("Rama B"), subtopics: [topic("B.1")] },
          ],
        },
        "imported",
        settings,
      ).ok,
    ).toBe(true);
  });
});

describe("calculateModuleProgress", () => {
  it("uses only leaf study topics to calculate progress", () => {
    expect(
      calculateModuleProgress([
        { id: "general", parentId: null, status: "active" },
        { id: "done", parentId: "general", status: "completed" },
        { id: "in-progress", parentId: "general", status: "active" },
        { id: "nested-parent", parentId: "general", status: "pending" },
        { id: "nested-leaf", parentId: "nested-parent", status: "pending" },
      ]),
    ).toBe(33);
  });

  it("returns zero when no study topics exist", () => {
    expect(calculateModuleProgress([])).toBe(0);
    expect(
      calculateModuleProgress([
        { id: "general", parentId: null, status: "active" },
      ]),
    ).toBe(0);
  });
});

describe("startStudyTopic", () => {
  it("allows starting a pending study topic regardless of earlier topics", () => {
    expect(
      startStudyTopic({ parentId: "general-topic", status: "pending" }),
    ).toEqual({ ok: true, value: { status: "active" } });
  });

  it("rejects general topics and topics that are no longer pending", () => {
    expect(startStudyTopic({ parentId: null, status: "pending" })).toEqual({
      ok: false,
      error: { code: "not-study-topic" },
    });
    expect(
      startStudyTopic({ parentId: "general-topic", status: "completed" }),
    ).toEqual({
      ok: false,
      error: { code: "topic-already-started" },
    });
  });
});
