// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ProgressProvider } from "../hooks/useProgress";
import { Quiz } from "./Quiz";

const options = [
  { html: "wrong", correct: false },
  { html: "right", correct: true },
];

function renderQuiz() {
  return render(
    <ProgressProvider>
      <Quiz
        stepId="test"
        blockKey="quiz"
        questionHtml="Which one?"
        options={options}
        explanationHtml="<p>Because.</p>"
      />
    </ProgressProvider>,
  );
}

describe("Quiz", () => {
  it("marks the correct answer and shows the explanation", async () => {
    const user = userEvent.setup();
    renderQuiz();

    await user.click(screen.getByRole("radio", { name: /right/ }));
    await user.click(screen.getByRole("button", { name: "Check answer" }));

    expect(screen.getByText("Correct")).toBeInTheDocument();
    expect(screen.getByText("Because.")).toBeInTheDocument();
  });

  it("marks a wrong answer and lets you try again", async () => {
    const user = userEvent.setup();
    renderQuiz();

    await user.click(screen.getByRole("radio", { name: /wrong/ }));
    await user.click(screen.getByRole("button", { name: "Check answer" }));
    expect(screen.getByText("Not quite")).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: /right/ }));
    expect(screen.queryByText("Not quite")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check answer" })).toBeEnabled();
  });
});
