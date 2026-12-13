import { useProgress } from "../hooks/useProgress";
import { Icon } from "./Icon";

interface CheckpointProps {
  stepId: string;
  items: string[];
}

export function Checkpoint({ stepId, items }: CheckpointProps) {
  const { isCheckpoint, setCheckpoint } = useProgress();
  const done = items.filter((_, index) => isCheckpoint(stepId, index)).length;

  return (
    <section className="checkpoint">
      <div className="checkpoint__head">
        <span className="checkpoint__icon">
          <Icon name="flag" size={16} />
        </span>
        <span>Before you move on</span>
        <span className="checkpoint__count">
          {done}/{items.length}
        </span>
      </div>
      <ul className="checkpoint__list">
        {items.map((item, index) => (
          <li key={index}>
            <label>
              <input
                type="checkbox"
                checked={isCheckpoint(stepId, index)}
                onChange={(event) => setCheckpoint(stepId, index, event.target.checked)}
              />
              <span dangerouslySetInnerHTML={{ __html: item }} />
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
