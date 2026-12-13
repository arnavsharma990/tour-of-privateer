import type { Tour } from "../content/types";
import { useProgress } from "../hooks/useProgress";
import { Icon } from "./Icon";

interface LandingProps {
  tour: Tour;
  onNavigate: (stepId: string) => void;
}

export function Landing({ tour, onNavigate }: LandingProps) {
  const { isComplete, completedCount } = useProgress();
  const total = tour.steps.length;
  const next = tour.steps.find((step) => !isComplete(step.id)) ?? tour.steps[0];
  const finished = completedCount === total;

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero__eyebrow">
          <span className="pill pill--accent">
            <Icon name="spark" size={13} /> Interactive tour
          </span>
          <span className="hero__meta">pvtr {tour.manifest.versions.pvtr} · SDK {tour.manifest.versions.sdk}</span>
        </div>
        <h1 className="hero__title">
          Tour of <span className="hero__title-accent">Privateer</span>
        </h1>
        <p className="hero__tagline">{tour.manifest.tagline}</p>
        <p className="hero__description">{tour.manifest.description}</p>
        {finished && (
          <p className="hero__finished">
            <Icon name="check" size={16} />
            You finished all {total} steps. Review a track below, or start again.
          </p>
        )}
        <div className="hero__actions">
          <button type="button" className="button button--primary" onClick={() => onNavigate(next.id)}>
            <Icon name="play" size={16} />
            {finished ? "Review from the start" : completedCount > 0 ? "Continue the tour" : "Start the tour"}
          </button>
          <button
            type="button"
            className="button button--ghost"
            onClick={() => document.getElementById("track-overview")?.scrollIntoView({ behavior: "smooth" })}
          >
            <Icon name="layers" size={16} />
            See the two tracks
          </button>
        </div>
        <div className="hero__stats">
          <span><strong>{total}</strong> short steps</span>
          <span><strong>{tour.tracks.length}</strong> tracks</span>
          <span><strong>{tour.steps.reduce((sum, step) => sum + step.minutes, 0)}</strong> minutes</span>
          <span><strong>0</strong> installs to start</span>
        </div>
      </section>

      <section className="tracks" id="track-overview" aria-labelledby="tracks-title">
        <div className="section-head">
          <div>
            <div className="eyebrow">The path</div>
            <h2 id="tracks-title">Two tracks, one loop</h2>
          </div>
          <p>Run it first. Build it second. Each track ends with a checkpoint, not a certificate.</p>
        </div>

        <div className="track-grid">
          {tour.tracks.map((track, index) => {
            const done = track.steps.filter((step) => isComplete(step.id)).length;
            const target = track.steps.find((step) => !isComplete(step.id)) ?? track.steps[0];
            const minutes = track.steps.reduce((sum, step) => sum + step.minutes, 0);
            return (
              <article className="track-card" key={track.id}>
                <div className="track-card__top">
                  <span className="track-card__number">{String(index + 1).padStart(2, "0")}</span>
                  <span className="pill">{track.steps.length} steps · {minutes} min</span>
                </div>
                <h3>{track.title}</h3>
                <p>{track.description}</p>
                <div className="track-card__progress">
                  <div className="bar">
                    <span style={{ width: `${track.steps.length ? (done / track.steps.length) * 100 : 0}%` }} />
                  </div>
                  <span>{done}/{track.steps.length}</span>
                </div>
                <button type="button" className="track-card__link" onClick={() => onNavigate(target.id)}>
                  {done === 0 ? "Start this track" : done === track.steps.length ? "Review this track" : "Resume this track"}
                  <Icon name="arrow-right" size={17} />
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section className="how" aria-labelledby="how-title">
        <div className="section-head">
          <div>
            <div className="eyebrow">How it works</div>
            <h2 id="how-title">Short pages. Real commands. No setup to start.</h2>
          </div>
        </div>
        <div className="how-grid">
          <div className="how-card">
            <span className="how-card__icon"><Icon name="book" size={19} /></span>
            <h3>One idea per page</h3>
            <p>Each step is a few minutes: a concept, one command or code sample, and a check.</p>
          </div>
          <div className="how-card">
            <span className="how-card__icon"><Icon name="terminal" size={19} /></span>
            <h3>Terminals you can drive</h3>
            <p>Type the command, take a hint, or reveal the whole session. Outputs are recorded from real runs.</p>
          </div>
          <div className="how-card">
            <span className="how-card__icon"><Icon name="shield" size={19} /></span>
            <h3>Checked against releases</h3>
            <p>Examples are pinned to a pvtr and SDK version, and CI checks every CLI command against the pinned binary.</p>
          </div>
        </div>
      </section>

      <section className="honesty">
        <Icon name="info" size={18} />
        <p>
          The terminal is a recording, not a sandbox. Nothing runs on this page. When a step needs a real machine,
          it says so and gives you the exact commands to run locally.
        </p>
      </section>
    </div>
  );
}
