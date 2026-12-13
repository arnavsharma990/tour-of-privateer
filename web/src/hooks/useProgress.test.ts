import { describe, expect, it } from "vitest";
import { readProgress } from "./useProgress";

describe("readProgress", () => {
  it("returns empty progress for missing or broken data", () => {
    expect(readProgress(null)).toEqual({ completed: [], checkpoints: {}, quizzes: {} });
    expect(readProgress("{not json")).toEqual({ completed: [], checkpoints: {}, quizzes: {} });
    expect(readProgress(JSON.stringify({ completed: "nope" }))).toEqual({
      completed: [],
      checkpoints: {},
      quizzes: {},
    });
  });

  it("keeps a valid saved state", () => {
    const state = { completed: ["a"], checkpoints: { a: [true] }, quizzes: { "a:0": 1 } };
    expect(readProgress(JSON.stringify(state))).toEqual(state);
  });
});
