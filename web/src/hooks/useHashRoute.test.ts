import { describe, expect, it } from "vitest";
import { parseHash, routePath } from "./useHashRoute";

describe("parseHash", () => {
  it("treats empty and root hashes as home", () => {
    expect(parseHash("")).toEqual({ name: "home" });
    expect(parseHash("#/")).toEqual({ name: "home" });
  });

  it("reads and decodes a step id", () => {
    expect(parseHash("#/step/mental-model")).toEqual({ name: "step", id: "mental-model" });
    expect(parseHash("#/step/write%20config")).toEqual({ name: "step", id: "write config" });
  });

  it("falls back to home for unknown routes", () => {
    expect(parseHash("#/nope")).toEqual({ name: "home" });
  });
});

describe("routePath", () => {
  it("returns a path-shaped label", () => {
    expect(routePath({ name: "home" })).toBe("/");
    expect(routePath({ name: "step", id: "publish" })).toBe("/step/publish");
  });
});
