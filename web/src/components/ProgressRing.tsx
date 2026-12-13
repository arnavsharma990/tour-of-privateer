interface ProgressRingProps {
  value: number;
  total: number;
  size?: number;
  stroke?: number;
  showLabel?: boolean;
}

export function ProgressRing({ value, total, size = 42, stroke = 4, showLabel = true }: ProgressRingProps) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const fraction = total > 0 ? Math.min(1, value / total) : 0;

  return (
    <span className="ring" title={`${value} of ${total} steps complete`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${value} of ${total} steps complete`}>
        <circle className="ring__track" cx={size / 2} cy={size / 2} r={radius} strokeWidth={stroke} fill="none" />
        <circle
          className="ring__value"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - fraction)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      {showLabel && <span className="ring__label">{Math.round(fraction * 100)}%</span>}
    </span>
  );
}
