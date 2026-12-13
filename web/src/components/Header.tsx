import type { Theme } from "../hooks/useTheme";
import { Icon } from "./Icon";
import { ProgressRing } from "./ProgressRing";

interface HeaderProps {
  completed: number;
  total: number;
  theme: Theme;
  onToggleTheme: () => void;
  onHome: () => void;
  onMenu: () => void;
  onShortcuts: () => void;
}

export function Header({ completed, total, theme, onToggleTheme, onHome, onMenu, onShortcuts }: HeaderProps) {
  return (
    <header className="topbar">
      <button type="button" className="brand" onClick={onHome} aria-label="Tour of Privateer home">
        <span className="brand__mark">
          <Icon name="compass" size={20} />
        </span>
        <span className="brand__text">
          <span className="brand__title">Tour of Privateer</span>
          <span className="brand__sub">OpenSSF · Privateer</span>
        </span>
      </button>

      <div className="topbar__spacer" />

      <div className="topbar__progress" title={`${completed} of ${total} steps complete`}>
        <ProgressRing value={completed} total={total} size={28} stroke={3} showLabel={false} />
        <span>
          <strong>{completed}</strong>/{total} steps
        </span>
      </div>

      <button type="button" className="icon-button" onClick={onShortcuts} aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)">
        <Icon name="keyboard" size={18} />
      </button>
      <button
        type="button"
        className="icon-button"
        onClick={onToggleTheme}
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      >
        <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
      </button>
      <button type="button" className="icon-button icon-button--menu" onClick={onMenu} aria-label="Open step list" title="Steps">
        <Icon name="menu" size={19} />
      </button>
    </header>
  );
}
