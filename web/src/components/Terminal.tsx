import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { TerminalCommand } from "../content/types";

interface TerminalProps {
  title?: string;
  commands: TerminalCommand[];
}

function normalize(command: string): string {
  return command
    .replace(/\\\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * A scripted terminal.
 *
 * Outputs are recorded from real sessions and shipped with the content, so the
 * tour works with no install, no network and no sandbox. The user can type each
 * command, take a hint, use tab completion or history, or reveal the whole
 * session. The same commands are meant to be pasted into a real shell.
 */
export function Terminal({ title = "Terminal", commands }: TerminalProps) {
  const [executed, setExecuted] = useState(0);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyPos, setHistoryPos] = useState(0);
  const [copied, setCopied] = useState<number | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const copyTimer = useRef<number | undefined>(undefined);

  const done = executed >= commands.length;
  const next = done ? undefined : commands[executed];

  useEffect(() => {
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [executed]);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const execute = (raw: string) => {
    if (!next) return;
    const typed = raw.trim();
    if (typed && normalize(typed) !== normalize(next.command)) {
      setError("That is not the next command in this session. Take the hint, or clear the prompt and press Enter.");
      return;
    }
    setExecuted((count) => count + 1);
    setInput("");
    setError(null);
    setAnnouncement(next.command ? `Ran ${next.command}` : "Continued the session");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (input.trim()) {
      setHistory((entries) => [...entries.slice(-49), input.trim()]);
      setHistoryPos(history.length + 1);
    }
    execute(input);
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Tab") {
      event.preventDefault();
      if (next?.command) setInput(next.command);
      return;
    }
    if (event.key === "ArrowUp") {
      if (history.length === 0) return;
      event.preventDefault();
      const position = Math.max(0, historyPos - 1);
      setHistoryPos(position);
      setInput(history[position]);
      return;
    }
    if (event.key === "ArrowDown") {
      if (history.length === 0) return;
      event.preventDefault();
      const position = Math.min(history.length, historyPos + 1);
      setHistoryPos(position);
      setInput(position === history.length ? "" : history[position]);
    }
  };

  const copyCommand = async (command: string, index: number) => {
    if (!navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(command);
      setCopied(index);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(null), 1300);
    } catch {
      setCopied(null);
    }
  };

  const reset = () => {
    setExecuted(0);
    setInput("");
    setError(null);
    setHistory([]);
    setHistoryPos(0);
    setCopied(null);
    setAnnouncement("Terminal reset");
  };

  return (
    <section className="terminal" aria-label={`${title}, simulated terminal`}>
      <header className="terminal__bar">
        <span className="terminal__dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="terminal__title">{title}</span>
        <span className="terminal__badge">simulated</span>
        <span className="terminal__count">
          {executed}/{commands.length}
        </span>
        <div className="terminal__actions">
          {!done && (
            <button
              type="button"
              onClick={() => {
                if (next) {
                  setInput(next.command);
                  inputRef.current?.focus();
                }
              }}
            >
              Hint
            </button>
          )}
          {!done && (
            <button type="button" onClick={() => setExecuted(commands.length)}>
              Reveal all
            </button>
          )}
          {executed > 0 && (
            <button type="button" onClick={reset}>
              Reset
            </button>
          )}
        </div>
      </header>

      <div className="terminal__body" ref={bodyRef}>
        {commands.slice(0, executed).map((command, index) => (
          <div className="term-block" key={index}>
            {command.command && (
              <div className="term-line term-line--cmd">
                <span className="term-prompt">$</span>
                <span className="term-command">{command.command}</span>
                <button
                  type="button"
                  className="term-copy"
                  onClick={() => copyCommand(command.command, index)}
                  aria-label={`Copy ${command.command}`}
                >
                  {copied === index ? "copied" : "copy"}
                </button>
              </div>
            )}
            {command.output.map((line, lineIndex) => (
              <div className="term-line term-line--out" key={lineIndex}>
                {line || "\u00a0"}
              </div>
            ))}
          </div>
        ))}

        {!done && next && (
          <form className="term-line term-line--input" onSubmit={submit}>
            <span className="term-prompt">$</span>
            {next.command ? (
              <input
                ref={inputRef}
                value={input}
                onChange={(event) => {
                  setInput(event.target.value);
                  setHistoryPos(history.length);
                }}
                onKeyDown={onInputKeyDown}
                placeholder="type the command, or press Enter"
                aria-label="Terminal command"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
            ) : (
              <span className="term-muted">Press Enter to continue</span>
            )}
            <span className="term-cursor" aria-hidden="true" />
          </form>
        )}

        {error && <div className="terminal__error">{error}</div>}
        {done && (
          <div className="terminal__done">
            Session complete. Paste the same commands into your own shell when you are ready.
          </div>
        )}
      </div>

      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>
    </section>
  );
}
