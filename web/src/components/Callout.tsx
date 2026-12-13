import type { CalloutTone } from "../content/types";
import { Icon, type IconName } from "./Icon";
import { Markdown } from "./Markdown";

const ICONS: Record<CalloutTone, IconName> = {
  note: "info",
  tip: "bulb",
  warning: "alert",
  danger: "alert",
};

const LABELS: Record<CalloutTone, string> = {
  note: "Note",
  tip: "Tip",
  warning: "Watch out",
  danger: "Danger",
};

interface CalloutProps {
  tone: CalloutTone;
  title?: string;
  html: string;
}

export function Callout({ tone, title, html }: CalloutProps) {
  return (
    <aside className={`callout callout--${tone}`}>
      <div className="callout__head">
        <span className="callout__icon">
          <Icon name={ICONS[tone]} size={17} />
        </span>
        <span>{title ?? LABELS[tone]}</span>
      </div>
      <Markdown html={html} className="callout__body prose" />
    </aside>
  );
}
