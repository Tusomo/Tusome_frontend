"use client";

import type { LucideIcon } from "lucide-react";
import { useId, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type HeroStat = {
  label: string;
  value: string;
};

type StudentPageHeroProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  icon?: LucideIcon;
  stats?: HeroStat[];
  actions?: ReactNode;
  className?: string;
};

/**
 * Clean neutral W3Schools-style page banner shared by student subpages:
 * neutral card surface, standalone dark icon (no colored icon box),
 * Neucha display title, and bordered inline stat tiles.
 */
export function StudentPageHero({
  eyebrow,
  title,
  description,
  icon: Icon,
  stats,
  actions,
  className,
}: StudentPageHeroProps) {
  const titleId = useId();
  const hasStats = Boolean(stats && stats.length > 0);

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "rounded-xl border border-border bg-card p-5 sm:p-6",
        className,
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          {Icon ? (
            <Icon
              className="mt-1 size-6 shrink-0 text-foreground"
              strokeWidth={1.75}
              aria-hidden
            />
          ) : null}
          <div className="min-w-0 space-y-1">
            {eyebrow ? (
              <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                <span aria-hidden className="h-3 w-1 rounded-full bg-[#FFD926]" />
                {eyebrow}
              </p>
            ) : null}
            <h1
              id={titleId}
              className="font-display text-3xl leading-tight tracking-tight text-foreground sm:text-4xl"
            >
              {title}
            </h1>
            {description ? (
              <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
            ) : null}
          </div>
        </div>

        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>

      {hasStats ? (
        <dl className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {stats?.map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg border border-border bg-sr-tint px-3.5 py-2.5"
            >
              <dt className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                {stat.label}
              </dt>
              <dd className="mt-0.5 truncate font-display text-2xl leading-tight text-foreground tabular-nums">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
