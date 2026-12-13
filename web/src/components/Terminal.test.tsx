// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Terminal } from "./Terminal";

const commands = [
  { command: "pvtr version", output: ["v0.25.0"] },
  { command: "pvtr env", output: ["Binary: /usr/bin/pvtr"] },
];

describe("Terminal", () => {
  it("runs the next command on Enter and shows its output", async () => {
    const user = userEvent.setup();
    render(<Terminal title="Test" commands={commands} />);

    const input = screen.getByLabelText("Terminal command");
    await user.click(input);
    await user.keyboard("{Enter}");

    expect(await screen.findByText("v0.25.0")).toBeInTheDocument();
    expect(screen.queryByText("Binary: /usr/bin/pvtr")).not.toBeInTheDocument();
  });

  it("rejects a command that is not next, then fills the hint", async () => {
    const user = userEvent.setup();
    render(<Terminal title="Test" commands={commands} />);

    const input = screen.getByLabelText("Terminal command");
    await user.type(input, "pvtr nope{Enter}");
    expect(screen.getByText(/not the next command/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Hint" }));
    expect(input).toHaveValue("pvtr version");
  });

  it("completes the next command with Tab", async () => {
    const user = userEvent.setup();
    render(<Terminal title="Test" commands={commands} />);

    const input = screen.getByLabelText("Terminal command");
    await user.type(input, "pvtr");
    await user.keyboard("{Tab}");

    expect(input).toHaveValue("pvtr version");
  });

  it("recalls a submitted command with ArrowUp", async () => {
    const user = userEvent.setup();
    render(<Terminal title="Test" commands={commands} />);

    const input = screen.getByLabelText("Terminal command");
    await user.type(input, "pvtr nope{Enter}");
    await user.keyboard("{ArrowUp}");

    expect(input).toHaveValue("pvtr nope");
  });

  it("shows how many commands have run", async () => {
    const user = userEvent.setup();
    render(<Terminal title="Test" commands={commands} />);

    expect(screen.getByText("0/2")).toBeInTheDocument();
    await user.click(screen.getByLabelText("Terminal command"));
    await user.keyboard("{Enter}");
    expect(screen.getByText("1/2")).toBeInTheDocument();
  });

  it("reveals the whole session", async () => {
    const user = userEvent.setup();
    render(<Terminal title="Test" commands={commands} />);

    await user.click(screen.getByRole("button", { name: "Reveal all" }));

    expect(screen.getByText("v0.25.0")).toBeInTheDocument();
    expect(screen.getByText("Binary: /usr/bin/pvtr")).toBeInTheDocument();
    expect(screen.getByText(/Session complete/)).toBeInTheDocument();
  });
});
