import { clampProgress } from "@/lib/v2/select-work";

/** Accent progress ring used on project list rows and board cards. */
export function ProgressRing({
  value,
  size = 14,
  showLabel = true,
}: {
  value: number;
  size?: number;
  showLabel?: boolean;
}) {
  const percent = clampProgress(value);
  const r = 5.5;
  const c = 2 * Math.PI * r;
  const dash = (percent / 100) * c;

  return (
    <span className="work-progress" aria-label={`${percent}% complete`}>
      <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true">
        <circle cx="7" cy="7" r={r} fill="none" stroke="var(--border-strong)" strokeWidth="2" />
        <circle
          cx="7"
          cy="7"
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2"
          strokeDasharray={`${dash} ${c}`}
          transform="rotate(-90 7 7)"
        />
      </svg>
      {showLabel ? <span className="work-progress-n">{percent}%</span> : null}
    </span>
  );
}
