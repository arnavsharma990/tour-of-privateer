import { useMemo, useState } from "react";
import type { Tour } from "../content/types";
import { useProgress } from "../hooks/useProgress";
import { Icon } from "./Icon";
import { ProgressRing } from "./ProgressRing";

interface SidebarProps {
  tour: Tour;
  currentStepId?: string;
  open: boolean;
  onNavigate: (stepId: string) => void;
  onClose: () => void;
}

export function Sidebar({ tour, currentStepId, open, onNavigate, onClose }: SidebarProps) {
  const [query, setQuery] = useState("");
  const { completedCount, isComplete, reset } = useProgress();
  const total = tour.steps.length;
  const normalized = query.trim().toLowerCase();

  const visible = useMemo(
    () =>
      tour.tracks.map((track) => ({
        ...track,
        steps: track.steps.filter(
          (step) =>
            !normalized ||
            step.title.toLowerCase().includes(normalized) ||
            step.summary.toLowerCase().includes(normalized),
        ),
      })),
    [normalized, tour.tracks],
  );

  const matches = visible.reduce((sum, track) => sum + track.steps.length, 0);

  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar ${open ? "sidebar--open" : ""}`} aria-label="Tour steps">
        <div className="sidebar__head">
          <div className="sidebar__progress">
            <ProgressRing value={completedCount} total={total} size={46} stroke={4} />
            <div>
              <div className="sidebar__progress-title">Your progress</div>
              <div className="sidebar__progress-sub">
                {completedCount} of {total} steps
              </div>
            </div>
          </div>
          <button type="button" className="icon-button sidebar__close" onClick={onClose} aria-label="Close step list">
            <Icon name="close" size={18} />
          </button>
        </div>

        <label className="search">
          <Icon name="search" size={16} />
          <input
            data-search
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search the tour"
            aria-label="Search the tour"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search">
              <Icon name="close" size={14} />
            </button>
          )}
        </label>

        <nav className="sidebar__nav">
          {visible.map((track, trackIndex) => (
            <section className="tracknav" key={track.id}>
              <div className="tracknav__head">
                <span className="tracknav__index">{String(trackIndex + 1).padStart(2, "0")}</span>
                <span>{track.title}</span>
              </div>
              {track.steps.length === 0 ? (
                <p className="tracknav__empty">No steps match.</p>
              ) : (
                <ol className="tracknav__list">
                  {track.steps.map((step) => {
                    const done = isComplete(step.id);
                    return (
                      <li key={step.id}>
                        <button
                          type="button"
                          className={`stepnav ${currentStepId === step.id ? "stepnav--current" : ""} ${
                            done ? "stepnav--done" : ""
                          }`}
                          onClick={() => onNavigate(step.id)}
                          aria-current={currentStepId === step.id ? "step" : undefined}
                        >
                          <span className="stepnav__marker">
                            {done ? <Icon name="check" size={12} /> : null}
                          </span>
                          <span className="stepnav__title">{step.title}</span>
                          <span className="stepnav__minutes">{step.minutes}m</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          ))}
          {matches === 0 && <p className="sidebar__empty">Nothing matches “{query}”.</p>}
        </nav>

        <div className="sidebar__foot">
          <div className="pins">
            <span>pvtr {tour.manifest.versions.pvtr}</span>
            <span>SDK {tour.manifest.versions.sdk}</span>
          </div>
          <button type="button" className="link-button" onClick={() => { if (window.confirm("Reset all tour progress?")) reset(); }}>
            Reset progress
          </button>
        </div>
      </aside>
    </>
  );
}
