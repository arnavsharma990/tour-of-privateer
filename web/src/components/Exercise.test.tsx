// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { ProgressProvider } from "../hooks/useProgress";
import { Exercise } from "./Exercise";

const answers = ["pvtr list --installable"];

function renderExercise() {
  return render(
    <ProgressProvider>
      <Exercise
        stepId="discover"
        blockKey="list-command"
        promptHtml="<p>List every plugin you can install.</p>"
        answers={answers}
        hintHtml="Use <code>--installable</code>."
        successHtml="<p>That is the discovery command.</p>"
      />
    </ProgressProvider>,
  );
}

beforeEach(() => localStorage.clear());

describe("Exercise", () => {
  it("accepts a normalized answer and shows the explanation", async () => {
    const user = userEvent.setup();
    renderExercise();

    const input = screen.getByLabelText("Your answer");
    await user.type(input, "$ pvtr   list --installable");
    await user.click(screen.getByRole("button", { name: "Check" }));

    expect(screen.getByText("Correct.")).toBeInTheDocument();
    expect(screen.getByText("That is the discovery command.")).toBeInTheDocument();
    expect(input).toBeDisabled();
  });

  it("rejects a wrong answer and can reveal the hint and answer", async () => {
    const user = userEvent.setup();
    renderExercise();

    const input = screen.getByLabelText("Your answer");
    await user.type(input, "pvtr list");
    await user.click(screen.getByRole("button", { name: "Check" }));
    expect(screen.getByText(/Not quite/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Hint" }));
    expect(screen.getByText("--installable")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show answer" }));
    expect(screen.getByText("pvtr list --installable", { selector: "code" })).toBeInTheDocument();
  });
});
