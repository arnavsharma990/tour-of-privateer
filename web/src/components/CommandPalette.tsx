import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { Step, Tour } from "../content/types";
import { Icon, type IconName } from "./Icon";

interface CommandPaletteProps {
  tour: Tour;
  onClose: () => void;
  onNavigate: (stepId: string) => void;
  onHome: () => void;
  onToggleTheme: () => void;
  onShowShortcuts: () => void;
}

type PaletteItem =
  | {
      kind: "step";
      id: string;
      title: string;
      hint: string;
      track: string;
      step: Step;
      bodyMatches: string[];
    }
  | { kind: "action"; id: string; title: string; hint: string; icon: IconName; run: () => void };

function score(item: PaletteItem, terms: string[]): number {
  const title = item.title.toLowerCase();
  const hint = item.hint.toLowerCase();
  let total = 0;

  for (const term of terms) {
    const inTitle = title.indexOf(term);
    const inHint = hint.indexOf(term);
    const inBody = item.kind === "step" && item.bodyMatches.includes(term);
    if (inTitle === -1 && inHint === -1 && !inBody) return -1;

    if (inTitle === 0) total += 20;
    else if (inTitle > 0) total += 12;
    else if (inHint >= 0) total += 6;
    else total += 2;
  }
  return total;
}


/**
 * Keyboard-first command palette.
 *
 * The input owns focus and arrow keys; results are a listbox referenced by
 * `aria-activedescendant`, so a screen reader follows the active option without
 * moving focus out of the text field.
 */
export function CommandPalette({
  tour,
  onClose,
  onNavigate,
  onHome,
  onToggleTheme,
  onShowShortcuts,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const actions = useMemo<PaletteItem[]>(
    () => [
      { kind: "action", id: "action-overview", title: "Go to overview", hint: "Home", icon: "compass", run: onHome },
      { kind: "action", id: "action-theme", title: "Toggle theme", hint: "Light or dark", icon: "sun", run: onToggleTheme },
      {
        kind: "action",
        id: "action-shortcuts",
        title: "Keyboard shortcuts",
        hint: "Show every shortcut",
        icon: "keyboard",
        run: onShowShortcuts,
      },
    ],
    [onHome, onShowShortcuts, onToggleTheme],
  );

  const items = useMemo<PaletteItem[]>(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const trackById = new Map(tour.tracks.map((track) => [track.id, track]));
    const steps: PaletteItem[] = tour.steps.map((step) => ({
      kind: "step",
      id: `step-${step.id}`,
      title: step.title,
      hint: step.summary,
      track: trackById.get(step.track)?.short ?? step.track,
      step,
      bodyMatches: terms.filter((term) => tour.searchIndex[term]?.includes(step.id)),
    }));
    const all: PaletteItem[] = [...actions, ...steps];

    if (terms.length === 0) return all;

    return all
      .map((item) => ({ item, score: score(item, terms) }))
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.item);
  }, [actions, query, tour]);

  const activeItem = items[active];

  useEffect(() => {
    inputRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    setActive((current) => Math.min(current, Math.max(0, items.length - 1)));
  }, [items.length]);

  useEffect(() => {
    if (!activeItem) return;
    document.getElementById(`palette-option-${activeItem.id}`)?.scrollIntoView?.({ block: "nearest" });
  }, [activeItem]);

  const choose = (item: PaletteItem) => {
    if (item.kind === "step") onNavigate(item.step.id);
    else item.run();
    onClose();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => Math.min(current + 1, items.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => Math.max(current - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activeItem) choose(activeItem);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }
  };

  return (
    <div
      className="palette-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="palette" role="dialog" aria-modal="true" aria-label="Search and commands">
        <div className="palette__field">
          <Icon name="search" size={17} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Jump to a step or run a command"
            aria-label="Search steps and commands"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-autocomplete="list"
            aria-activedescendant={activeItem ? `palette-option-${activeItem.id}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>esc</kbd>
        </div>

        <ul className="palette__list" id="palette-results" role="listbox" aria-label="Results">
          {items.map((item, index) => (
            <li
              key={item.id}
              id={`palette-option-${item.id}`}
              role="option"
              aria-selected={index === active}
              className={`palette__item ${index === active ? "palette__item--active" : ""}`}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(item)}
            >
              <span className="palette__icon">
                <Icon name={item.kind === "step" ? "book" : item.icon} size={16} />
              </span>
              <span className="palette__body">
                <span className="palette__title">{item.title}</span>
                <span className="palette__hint">{item.hint}</span>
              </span>
              {item.kind === "step" && <span className="palette__tag">{item.track}</span>}
              {index === active && <kbd>↵</kbd>}
            </li>
          ))}
          {items.length === 0 && <li className="palette__empty">No matches for “{query}”.</li>}
        </ul>

        <div className="palette__footer">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> navigate
          </span>
          <span>
            <kbd>↵</kbd> open
          </span>
          <span>
            <kbd>esc</kbd> close
          </span>
        </div>
      </div>
    </div>
  );
}
