import { useEffect, useRef } from "react";
import { Icon } from "./Icon";

interface ShortcutsDialogProps {
  onClose: () => void;
}

const SHORTCUTS: Array<[string, string]> = [
  ["⌘K / Ctrl K", "Search steps and commands"],
  ["→ / ←", "Next or previous step"],
  ["?", "Toggle this dialog"],
  ["/", "Open search"],
  ["Esc", "Close a dialog"],
];

export function ShortcutsDialog({ onClose }: ShortcutsDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();

    const node = dialogRef.current;
    if (!node) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        node.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => !element.hasAttribute("disabled"));
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    node.addEventListener("keydown", onKeyDown);
    return () => node.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div
        ref={dialogRef}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="dialog__head">
          <h2 id="shortcuts-title">Keyboard shortcuts</h2>
          <button ref={closeRef} type="button" className="icon-button" onClick={onClose} aria-label="Close shortcuts">
            <Icon name="close" size={17} />
          </button>
        </div>
        <dl className="shortcut-list">
          {SHORTCUTS.map(([keys, description]) => (
            <div key={keys}>
              <dt><kbd>{keys}</kbd></dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
        <p className="dialog__note">Shortcuts are ignored while you are typing in a terminal or a search field.</p>
      </div>
    </div>
  );
}
