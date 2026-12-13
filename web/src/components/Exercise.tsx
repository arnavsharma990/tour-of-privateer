import { useState } from "react";
import { useProgress } from "../hooks/useProgress";
import { Icon } from "./Icon";
import { Markdown } from "./Markdown";

interface ExerciseProps {
  stepId: string;
  blockKey: string;
  promptHtml: string;
  answers: string[];
  hintHtml?: string;
  successHtml?: string;
}

function normalize(value: string): string {
  return value.trim().replace(/^\$\s*/, "").replace(/\s+/g, " ");
}

/**
 * A free-text exercise with a deterministic answer.
 *
 * Answers are normalized (leading prompt and whitespace) and may have
 * alternatives separated by `||` in the content. Solved state is persisted.
 */
export function Exercise({ stepId, blockKey, promptHtml, answers, hintHtml, successHtml }: ExerciseProps) {
  const key = `${stepId}:${blockKey}`;
  const { isExerciseSolved, solveExercise } = useProgress();
  const solved = isExerciseSolved(key);
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<"idle" | "wrong" | "right">(solved ? "right" : "idle");
  const [showHint, setShowHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const check = () => {
    const typed = normalize(value);
    const correct = answers.some((answer) => normalize(answer) === typed);
    setStatus(correct ? "right" : "wrong");
    if (correct) solveExercise(key);
  };

  return (
    <section className={`exercise ${status === "right" ? "exercise--solved" : ""}`}>
      <div className="exercise__eyebrow">
        <Icon name="code" size={14} />
        Your turn
      </div>

      <Markdown html={promptHtml} className="exercise__prompt prose" />

      <form
        className="exercise__form"
        onSubmit={(event) => {
          event.preventDefault();
          check();
        }}
      >
        <span className="exercise__mark" aria-hidden="true">
          ›
        </span>
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Type your answer"
          aria-label="Your answer"
          disabled={status === "right"}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        <button type="submit" className="button button--small" disabled={status === "right" || value.trim() === ""}>
          Check
        </button>
      </form>

      {status === "wrong" && (
        <p className="exercise__feedback exercise__feedback--no">Not quite. Try again, or take the hint.</p>
      )}
      {status === "right" && (
        <p className="exercise__feedback exercise__feedback--ok">
          <Icon name="check" size={14} /> Correct.
        </p>
      )}

      <div className="exercise__actions">
        {hintHtml && (
          <button type="button" className="link-button" onClick={() => setShowHint((shown) => !shown)}>
            {showHint ? "Hide hint" : "Hint"}
          </button>
        )}
        {status !== "right" && (
          <button type="button" className="link-button" onClick={() => setShowAnswer((shown) => !shown)}>
            {showAnswer ? "Hide answer" : "Show answer"}
          </button>
        )}
      </div>

      {showHint && hintHtml && <Markdown html={hintHtml} className="exercise__hint prose" />}
      {showAnswer && status !== "right" && (
        <div className="exercise__answer">
          <span>One answer:</span> <code>{answers[0]}</code>
        </div>
      )}
      {status === "right" && successHtml && <Markdown html={successHtml} className="exercise__success prose" />}
    </section>
  );
}
