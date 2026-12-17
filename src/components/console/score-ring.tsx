import { cn } from "@/lib/utils";

type ScoreRingProps = {
  /** Percentage 0–100, or `null` when nothing has been marked yet. */
  value: number | null;
  size?: number;
  strokeWidth?: number;
  caption?: string;
  className?: string;
};

/**
 * Dependency-free SVG score gauge.
 *
 * `null` renders an empty track and an em dash instead of inventing a zero
 * score, so "no marks yet" and "scored 0%" can never be confused.
 */
export function ScoreRing({
  value,
  size = 136,
  strokeWidth = 12,
  caption = "Average score",
  className,
}: ScoreRingProps) {
  const hasValue = value !== null && Number.isFinite(value);
  const clamped = hasValue ? Math.max(0, Math.min(100, Math.round(value as number))) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;
  const center = size / 2;

  return (
    <div
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={hasValue ? `${caption}: ${clamped}%` : `${caption}: not available yet`}
        className="-rotate-90"
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-muted"
        />
        {hasValue ? (
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="stroke-primary transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
          />
        ) : null}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-heading text-2xl font-semibold tabular-nums">
          {hasValue ? `${clamped}%` : "—"}
        </span>
        <span className="mt-0.5 max-w-[7.5rem] text-xs leading-tight text-muted-foreground">
          {caption}
        </span>
      </div>
    </div>
  );
}
