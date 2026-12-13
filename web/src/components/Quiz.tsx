import { useState } from "react";
import { useProgress } from "../hooks/useProgress";
import { Icon } from "./Icon";
import { Markdown } from "./Markdown";

interface QuizProps {
  stepId: string;
  blockKey: string;
  questionHtml: string;
  options: Array<{ html: string; correct: boolean }>;
  explanationHtml?: string;
}

export function Quiz({ stepId, blockKey, questionHtml, options, explanationHtml }: QuizProps) {
  const key = `${stepId}:${blockKey}`;
  const { quizChoice, setQuiz } = useProgress();
  const selected = quizChoice(key);
  const [checked, setChecked] = useState(selected !== undefined);

  const choose = (choice: number) => {
    setQuiz(key, choice);
    setChecked(false);
  };

  const correct = selected !== undefined && options[selected]?.correct === true;

  return (
    <section className="quiz" aria-labelledby={`quiz-${key}`}>
      <div className="quiz__eyebrow">
        <Icon name="spark" size={15} />
        Check yourself
      </div>
      <div
        id={`quiz-${key}`}
        className="quiz__question"
        dangerouslySetInnerHTML={{ __html: questionHtml }}
      />

      <fieldset className="quiz__options">
        <legend className="sr-only">Answer options</legend>
        {options.map((option, choice) => {
          const isSelected = selected === choice;
          const state = checked
            ? option.correct
              ? "correct"
              : isSelected
                ? "wrong"
                : "idle"
            : isSelected
              ? "selected"
              : "idle";
          return (
            <label key={choice} className={`quiz__option quiz__option--${state}`}>
              <input
                type="radio"
                name={`quiz-${key}`}
                checked={isSelected}
                onChange={() => choose(choice)}
              />
              <span className="quiz__marker">{String.fromCharCode(65 + choice)}</span>
              <span className="quiz__text" dangerouslySetInnerHTML={{ __html: option.html }} />
              {checked && option.correct && (
                <span className="quiz__verdict quiz__verdict--ok">
                  <Icon name="check" size={16} />
                </span>
              )}
              {checked && isSelected && !option.correct && (
                <span className="quiz__verdict quiz__verdict--no">
                  <Icon name="close" size={16} />
                </span>
              )}
            </label>
          );
        })}
      </fieldset>

      <div className="quiz__actions">
        <button
          type="button"
          className="button button--small"
          disabled={selected === undefined || checked}
          onClick={() => setChecked(true)}
        >
          Check answer
        </button>
        {checked && (
          <span className={`quiz__result ${correct ? "quiz__result--ok" : "quiz__result--no"}`}>
            {correct ? "Correct" : "Not quite"}
          </span>
        )}
      </div>

      {checked && explanationHtml && (
        <Markdown html={explanationHtml} className="quiz__explanation prose" />
      )}
    </section>
  );
}
