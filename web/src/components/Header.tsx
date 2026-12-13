import type { Theme } from "../hooks/useTheme";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { ProgressRing } from "./ProgressRing";

interface HeaderProps {
  completed: number;
  total: number;
  theme: Theme;
  onToggleTheme: () => void;
  onHome: () => void;
  onMenu: () => void;
  onCommandPalette: () => void;
}

function modifierKey(): string {
  if (typeof navigator === "undefined") return "Ctrl";
  return /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";
}

export function Header({
  completed,
  total,
  theme,
  onToggleTheme,
  onHome,
  onMenu,
  onCommandPalette,
}: HeaderProps) {
  return (
    <header className="topbar">
      <button type="button" className="brand" onClick={onHome} aria-label="Tour of Privateer home">
        <Logo size={28} />
        <span className="brand__text">
          <span className="brand__title">Tour of Privateer</span>
          <span className="brand__sub">OpenSSF</span>
        </span>
      </button>

      <div className="topbar__spacer" />

      <button type="button" className="search-trigger" onClick={onCommandPalette} aria-label="Search the tour">
        <Icon name="search" size={15} />
        <span className="search-trigger__label">Search</span>
        <kbd>{modifierKey()}K</kbd>
      </button>

      <div className="topbar__progress" title={`${completed} of ${total} steps complete`}>
        <ProgressRing value={completed} total={total} size={24} stroke={2.5} showLabel={false} />
        <span>
          <strong>{completed}</strong>/{total}
        </span>
      </div>

      <button
        type="button"
        className="icon-button"
        onClick={onToggleTheme}
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      >
        <Icon name={theme === "dark" ? "sun" : "moon"} size={17} />
      </button>
      <button type="button" className="icon-button icon-button--menu" onClick={onMenu} aria-label="Open step list" title="Steps">
        <Icon name="menu" size={18} />
      </button>
    </header>
  );
}
