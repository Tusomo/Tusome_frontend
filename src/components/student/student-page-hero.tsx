"use client";

import type { LucideIcon } from "lucide-react";
import { useId, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type HeroStat = {
  label: string;
  value: string;
};

type StudentPageHeroProps = {
  /** Small uppercase context line, e.g. "Student · Resources". */
  eyebrow?: string;
  title: string;
  description?: string;
  /** Optional mark rendered in a gold tile on the left of the title. */
  icon?: LucideIcon;
  /** Honest counters pulled from the page query — never invented numbers. */
  stats?: HeroStat[];
  /** Buttons or links aligned to the right on wide screens. */
  actions?: ReactNode;
  className?: string;
};

/**
 * Colourful page banner shared by the student pages.
 *
 * It mirrors the dashboard welcome panel: the gradient is built from the
 * `primary` token and the accent shapes are `aria-hidden`, so contrast holds in
 * both themes. Gold is used only for the icon tile, where the dark
 * `--sr-on-accent` ink keeps the label readable.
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
        "relative isolate overflow-hidden rounded-2xl bg-primary p-5 text-primary-foreground shadow-sm sm:p-6",
        className,
      )}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-20 -right-14 size-52 rounded-full bg-brand-gold/25 blur-3xl" />
        <div className="absolute -bottom-24 left-1/4 size-44 rounded-full bg-primary-foreground/10 blur-3xl" />
        <div className="absolute top-1/2 right-10 size-32 -translate-y-1/2 rounded-full border border-primary-foreground/10" />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          {Icon ? (
            <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold text-sr-on-accent shadow-sm">
              <Icon className="size-5" aria-hidden />
            </span>
          ) : null}
          <div className="min-w-0 space-y-1">
            {eyebrow ? (
              <p className="text-xs font-semibold tracking-[0.18em] text-primary-foreground/70 uppercase">
                {eyebrow}
              </p>
            ) : null}
            <h1
              id={titleId}
              className="font-heading text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
            >
              {title}
            </h1>
            {description ? (
              <p className="max-w-2xl text-sm text-primary-foreground/80">{description}</p>
            ) : null}
          </div>
        </div>

        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>

      {hasStats ? (
        <dl className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {stats?.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl bg-primary-foreground/10 px-3 py-2 ring-1 ring-primary-foreground/15"
            >
              <dt className="text-xs font-medium tracking-wide text-primary-foreground/90 uppercase">
                {stat.label}
              </dt>
              <dd className="truncate font-heading text-lg font-semibold">{stat.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
