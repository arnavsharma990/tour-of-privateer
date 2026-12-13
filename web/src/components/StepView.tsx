import type { Block, Step, Tour } from "../content/types";
import { useProgress } from "../hooks/useProgress";
import { Callout } from "./Callout";
import { Checkpoint } from "./Checkpoint";
import { Exercise } from "./Exercise";
import { Icon } from "./Icon";
import { Markdown } from "./Markdown";
import { Notes } from "./Notes";
import { Quiz } from "./Quiz";
import { Terminal } from "./Terminal";

interface StepViewProps {
  tour: Tour;
  step: Step;
  onNavigate: (stepId: string) => void;
  onHome: () => void;
}

function BlockView({ block, step }: { block: Block; step: Step }) {
  switch (block.type) {
    case "markdown":
      return <Markdown html={block.html} className="prose" />;
    case "terminal":
      return <Terminal title={block.title} commands={block.commands} />;
    case "quiz":
      return (
        <Quiz
          stepId={step.id}
          blockKey={block.key}
          questionHtml={block.questionHtml}
          options={block.options}
          explanationHtml={block.explanationHtml}
        />
      );
    case "callout":
      return <Callout tone={block.tone} title={block.title} html={block.html} />;
    case "checkpoint":
      return <Checkpoint stepId={step.id} items={block.items} />;
    case "exercise":
      return (
        <Exercise
          stepId={step.id}
          blockKey={block.key}
          promptHtml={block.promptHtml}
          answers={block.answers}
          hintHtml={block.hintHtml}
          successHtml={block.successHtml}
        />
      );
    default:
      return null;
  }
}

export function StepView({ tour, step, onNavigate, onHome }: StepViewProps) {
  const { isComplete, markComplete, toggleComplete } = useProgress();
  const flatIndex = tour.steps.findIndex((candidate) => candidate.id === step.id);
  const previous = flatIndex > 0 ? tour.steps[flatIndex - 1] : undefined;
  const next = flatIndex >= 0 && flatIndex < tour.steps.length - 1 ? tour.steps[flatIndex + 1] : undefined;
  const track = tour.tracks.find((candidate) => candidate.id === step.track);
  const trackIndex = track ? track.steps.findIndex((candidate) => candidate.id === step.id) : 0;
  const done = isComplete(step.id);

  const goNext = () => {
    markComplete(step.id);
    if (next) onNavigate(next.id);
    else onHome();
  };

  return (
    <article className="step" key={step.id}>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <button type="button" onClick={onHome}>Tour</button>
        <Icon name="chevron-right" size={11} />
        <span>{track?.title}</span>
        <Icon name="chevron-right" size={11} />
        <span>{trackIndex + 1} of {track?.steps.length}</span>
      </nav>

      <header className="step__header">
        <div className="step__meta">
          <span>{step.minutes} min</span>
          {step.lastVerified && (
            <>
              <span className="dot" />
              <span title="Last checked against the pinned releases">verified {step.lastVerified}</span>
            </>
          )}
          <span className="dot" />
          <span>{track?.short ?? step.track}</span>
        </div>
        <h1>{step.title}</h1>
        <p className="step__summary">{step.summary}</p>
      </header>

      <div className="step__body">
        {step.blocks.map((block, index) => (
          <BlockView block={block} step={step} key={index} />
        ))}
      </div>

      <div className="step__complete">
        <button
          type="button"
          className={`complete-toggle ${done ? "complete-toggle--done" : ""}`}
          onClick={() => toggleComplete(step.id)}
          aria-pressed={done}
        >
          <span className="complete-toggle__box">{done && <Icon name="check" size={13} />}</span>
          {done ? "Completed" : "Mark this step complete"}
        </button>
      </div>

      <Notes stepId={step.id} />

      <nav className="stepnav-footer" aria-label="Step navigation">
        {previous ? (
          <button type="button" className="stepnav-card stepnav-card--prev" onClick={() => onNavigate(previous.id)}>
            <span className="stepnav-card__label"><Icon name="arrow-left" size={14} /> Previous</span>
            <span className="stepnav-card__title">{previous.title}</span>
          </button>
        ) : (
          <button type="button" className="stepnav-card stepnav-card--prev" onClick={onHome}>
            <span className="stepnav-card__label"><Icon name="arrow-left" size={14} /> Back</span>
            <span className="stepnav-card__title">Tour overview</span>
          </button>
        )}
        <button type="button" className="stepnav-card stepnav-card--next" onClick={goNext}>
          <span className="stepnav-card__label">
            {next ? "Next" : "Finish"} <Icon name="arrow-right" size={14} />
          </span>
          <span className="stepnav-card__title">{next ? next.title : "Back to the overview"}</span>
        </button>
      </nav>
    </article>
  );
}
