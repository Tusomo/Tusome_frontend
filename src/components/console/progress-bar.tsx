import { cn } from "@/lib/utils";

const TONES = {
  primary: "bg-primary",
  gold: "bg-brand-gold",
  purple: "bg-sr-purple",
  green: "bg-sr-green",
  orange: "bg-sr-orange",
  pink: "bg-sr-pink",
} as const;

export type ProgressTone = keyof typeof TONES;

type ProgressBarProps = {
  /** Completion between 0 and 100; values outside the range are clamped. */
  value: number;
  /** Visible caption, also used as the accessible name when `ariaLabel` is absent. */
  label?: string;
  /** Spoken name when no visible label is rendered. */
  ariaLabel?: string;
  tone?: ProgressTone;
  className?: string;
};

/**
 * Slim, dependency-free progress meter.
 *
 * Values are clamped so a bad payload can never paint past the track, and the
 * `progressbar` element exposes exactly the number the label shows — the visual
 * and the spoken state never disagree.
 */
export function ProgressBar({
  value,
  label,
  ariaLabel,
  tone = "primary",
  className,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const name = ariaLabel ?? label ?? "Progress";

  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="truncate text-muted-foreground">{label}</span>
          <span className="shrink-0 font-medium tabular-nums">{clamped}%</span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none",
            TONES[tone],
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
