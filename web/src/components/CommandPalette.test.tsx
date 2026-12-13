// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Tour } from "../content/types";
import { CommandPalette } from "./CommandPalette";

const tour: Tour = {
  manifest: {
    schema: 1,
    title: "Test",
    tagline: "",
    versions: {},
    tracks: [{ id: "track", title: "Track", short: "Track", description: "", dir: "01" }],
  },
  tracks: [
    {
      id: "track",
      title: "Track",
      short: "Track",
      description: "",
      dir: "01",
      steps: [],
    },
  ],
  searchIndex: { idempotent: ["run"] },
  steps: [
    {
      id: "publish",
      title: "Publish it",
      summary: "Ship it",
      minutes: 5,
      track: "track",
      order: 0,
      verifiedAgainst: {},
      blocks: [],
    },
    {
      id: "run",
      title: "Run it",
      summary: "Use it",
      minutes: 5,
      track: "track",
      order: 1,
      verifiedAgainst: {},
      blocks: [],
    },
  ],
};

function renderPalette(onNavigate = vi.fn(), onClose = vi.fn()) {
  render(
    <CommandPalette
      tour={tour}
      onClose={onClose}
      onNavigate={onNavigate}
      onHome={vi.fn()}
      onToggleTheme={vi.fn()}
      onShowShortcuts={vi.fn()}
    />,
  );
  return { onNavigate, onClose };
}

describe("CommandPalette", () => {
  it("filters and opens a step", async () => {
    const user = userEvent.setup();
    const { onNavigate } = renderPalette();

    const input = screen.getByRole("combobox", { name: "Search steps and commands" });
    await user.type(input, "publish");
    await user.keyboard("{Enter}");

    expect(onNavigate).toHaveBeenCalledWith("publish");
  });

  it("matches step text through the search index", async () => {
    const user = userEvent.setup();
    const { onNavigate } = renderPalette();

    const input = screen.getByRole("combobox", { name: "Search steps and commands" });
    await user.type(input, "idempotent");
    await user.keyboard("{Enter}");

    expect(onNavigate).toHaveBeenCalledWith("run");
  });

  it("closes on Escape", async () => {
    const user = userEvent.setup();
    const { onClose } = renderPalette();

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
});
