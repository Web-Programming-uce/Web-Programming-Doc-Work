import { componentClass } from "./className";

export interface ProgressRingProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  valueText?: string;
  className?: string;
}

export function ProgressRing({ label, value, min = 0, max = 100, valueText, className }: ProgressRingProps) {
  const validRange = max > min && Number.isFinite(max - min);
  const lower = validRange ? min : 0;
  const upper = validRange ? max : 100;
  const current = Number.isNaN(value) ? lower : Math.min(upper, Math.max(lower, value));
  const percent = ((current - lower) / (upper - lower)) * 100;

  return (
    <div
      className={componentClass("sc-ui-progress", className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={lower}
      aria-valuemax={upper}
      aria-valuenow={current}
      aria-valuetext={valueText}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        <circle className="sc-ui-progress-track" cx="50" cy="50" r="43" />
        <circle
          className="sc-ui-progress-value"
          cx="50" cy="50" r="43" pathLength="100"
          transform="rotate(-90 50 50)"
          strokeDasharray="100"
          strokeDashoffset={100 - percent}
        />
      </svg>
      <span aria-hidden="true">{Math.round(percent)}%</span>
    </div>
  );
}
