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
  const minutes = tour.steps.reduce((sum, step) => sum + step.minutes, 0);

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero__eyebrow">
          <span>OpenSSF · Privateer</span>
          <span className="dot" />
          <span>pvtr {tour.manifest.versions.pvtr}</span>
          <span className="dot" />
          <span>SDK {tour.manifest.versions.sdk}</span>
        </div>
        <h1 className="hero__title">Tour of <span className="hero__title-accent">Privateer</span></h1>
        <p className="hero__tagline">{tour.manifest.tagline}</p>
        <p className="hero__description">{tour.manifest.description}</p>

        {finished && (
          <p className="hero__finished">
            <Icon name="check" size={15} />
            You finished all {total} steps.
          </p>
        )}

        <div className="hero__actions">
          <button type="button" className="button button--primary" onClick={() => onNavigate(next.id)}>
            <Icon name="play" size={15} />
            {finished ? "Review from the start" : completedCount > 0 ? "Continue" : "Start the tour"}
          </button>
          <button
            type="button"
            className="button button--ghost"
            onClick={() => document.getElementById("track-overview")?.scrollIntoView({ behavior: "smooth" })}
          >
            <Icon name="layers" size={15} />
            Browse tracks
          </button>
        </div>

        <div className="hero__stats">
          <span>{total} steps</span>
          <span className="dot" />
          <span>{minutes} min</span>
          <span className="dot" />
          <span>no setup to start</span>
        </div>
      </section>

      <section className="tracks" id="track-overview" aria-labelledby="tracks-title">
        <div className="section-head">
          <div>
            <div className="eyebrow">Tracks</div>
            <h2 id="tracks-title">From user to author</h2>
          </div>
          <p>Run it first. Build it second. Each track ends with a checkpoint.</p>
        </div>

        <div className="track-list">
          {tour.tracks.map((track, index) => {
            const done = track.steps.filter((step) => isComplete(step.id)).length;
            const target = track.steps.find((step) => !isComplete(step.id)) ?? track.steps[0];
            const trackMinutes = track.steps.reduce((sum, step) => sum + step.minutes, 0);
            return (
              <button type="button" className="track-row" key={track.id} onClick={() => onNavigate(target.id)}>
                <span className="track-row__num">{String(index + 1).padStart(2, "0")}</span>
                <span className="track-row__main">
                  <span className="track-row__title">{track.title}</span>
                  <span className="track-row__desc">{track.description}</span>
                </span>
                <span className="track-row__meta">
                  {track.steps.length} steps · {trackMinutes} min
                </span>
                <span className="track-row__progress">
                  <span className="bar">
                    <span style={{ width: `${track.steps.length ? (done / track.steps.length) * 100 : 0}%` }} />
                  </span>
                  <span className="track-row__count">
                    {done}/{track.steps.length}
                  </span>
                </span>
                <Icon name="arrow-right" size={16} />
              </button>
            );
          })}
        </div>
      </section>

      <section className="principles" aria-label="How the tour works">
        <div className="principle">
          <span className="principle__num">01</span>
          <div>
            <h3>One idea per page</h3>
            <p>Two to eight minutes, one concept, one example.</p>
          </div>
        </div>
        <div className="principle">
          <span className="principle__num">02</span>
          <div>
            <h3>Terminals you can drive</h3>
            <p>Type the command, take a hint, or reveal the session.</p>
          </div>
        </div>
        <div className="principle">
          <span className="principle__num">03</span>
          <div>
            <h3>Checked against releases</h3>
            <p>Pinned versions, dated steps, verified CLI commands.</p>
          </div>
        </div>
      </section>

      <p className="landing-note">
        <Icon name="info" size={15} />
        The terminal is a recording, not a sandbox. Real commands are always copyable.
      </p>
    </div>
  );
}
