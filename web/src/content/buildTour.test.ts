import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildTour } from "./buildTour";

const contentDir = fileURLToPath(new URL("../../../content", import.meta.url));

describe("buildTour", () => {
  const tour = buildTour(contentDir);

  it("loads the manifest and both tracks", () => {
    expect(tour.manifest.title).toBe("Tour of Privateer");
    expect(tour.tracks.map((track) => track.id)).toEqual(["run-plugins", "build-plugins"]);
  });

  it("has unique step ids and non-empty content", () => {
    const ids = tour.steps.map((step) => step.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(tour.steps.length).toBeGreaterThanOrEqual(12);
    for (const step of tour.steps) {
      expect(step.blocks.length).toBeGreaterThan(0);
      expect(step.minutes).toBeGreaterThan(0);
    }
  });

  it("builds an inverted search index", () => {
    const ids = tour.searchIndex["plugin"] ?? [];
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(tour.steps.some((step) => step.id === id)).toBe(true);
  });

  it("orders steps by filename inside each track", () => {
    for (const track of tour.tracks) {
      expect(track.steps.map((step) => step.order)).toEqual(track.steps.map((_, index) => index));
    }
  });
});
