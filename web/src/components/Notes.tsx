import { useProgress } from "../hooks/useProgress";
import { Icon } from "./Icon";

/** A per-step notepad kept in localStorage. Collapsed until opened. */
export function Notes({ stepId }: { stepId: string }) {
  const { note, setNote } = useProgress();

  return (
    <details className="notes">
      <summary>
        <Icon name="book" size={15} />
        Your notes
      </summary>
      <textarea
        value={note(stepId)}
        onChange={(event) => setNote(stepId, event.target.value)}
        placeholder="What clicked? What do you want to try next?"
        rows={4}
        aria-label="Notes for this step"
      />
      <span className="notes__hint">Saved in this browser.</span>
    </details>
  );
}
