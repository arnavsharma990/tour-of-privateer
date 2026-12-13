import { describe, expect, it } from "vitest";
import { readProgress } from "./useProgress";

describe("readProgress", () => {
  it("returns empty progress for missing or broken data", () => {
    expect(readProgress(null)).toEqual({ completed: [], checkpoints: {}, quizzes: {}, exercises: {}, notes: {} });
    expect(readProgress("{not json")).toEqual({ completed: [], checkpoints: {}, quizzes: {}, exercises: {}, notes: {} });
    expect(readProgress(JSON.stringify({ completed: "nope" }))).toEqual({
      completed: [],
      checkpoints: {},
      quizzes: {},
      exercises: {},
      notes: {},
    });
  });

  it("keeps a valid saved state", () => {
    const state = {
      completed: ["a"],
      checkpoints: { a: [true] },
      quizzes: { "a:0": 1 },
      exercises: { "a:0": true },
      notes: { a: "remember this" },
    };
    expect(readProgress(JSON.stringify(state))).toEqual(state);
  });

  it("fills new fields when reading older saved state", () => {
    const old = { completed: ["a"], checkpoints: {}, quizzes: {} };
    expect(readProgress(JSON.stringify(old))).toEqual({
      completed: ["a"],
      checkpoints: {},
      quizzes: {},
      exercises: {},
      notes: {},
    });
  });
});
