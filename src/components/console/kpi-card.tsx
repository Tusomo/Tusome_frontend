import { ArrowUpRight, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const TONES = {
  blue: { tile: "bg-primary/10 text-primary", glow: "from-primary/20" },
  gold: { tile: "bg-brand-gold/25 text-brand-ink", glow: "from-brand-gold/25" },
  purple: { tile: "bg-sr-purple/10 text-sr-purple", glow: "from-sr-purple/20" },
  green: { tile: "bg-sr-green/10 text-sr-green", glow: "from-sr-green/20" },
  orange: { tile: "bg-sr-orange/15 text-sr-orange", glow: "from-sr-orange/20" },
  pink: { tile: "bg-sr-pink/15 text-sr-pink", glow: "from-sr-pink/20" },
} as const;

export type KpiTone = keyof typeof TONES;

type KpiCardProps = {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: KpiTone;
  /** Turns the whole metric into a link to its detail page. */
  href?: string;
  className?: string;
};

/**
 * A single honest metric with a colour-coded icon tile.
 *
 * The value is always real data from the report; there is no placeholder mode,
 * so an empty console shows `0` rather than a fabricated number.
 */
export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "blue",
  href,
  className,
}: KpiCardProps) {
  const { tile, glow } = TONES[tone];

  const content = (
    <CardContent className="relative space-y-2">
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -top-12 -right-10 size-24 rounded-full bg-gradient-to-br to-transparent blur-2xl",
          glow,
        )}
      />
      <div className="flex items-start justify-between gap-2">
        <span className={cn("flex size-9 items-center justify-center rounded-lg", tile)}>
          <Icon className="size-4" aria-hidden />
        </span>
        {href ? (
          <ArrowUpRight
            className="size-4 text-muted-foreground/50 transition-colors group-hover/card:text-primary"
            aria-hidden
          />
        ) : null}
      </div>
      <div className="relative">
        <p className="font-heading text-2xl leading-none font-semibold tabular-nums">{value}</p>
        <p className="mt-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </p>
      </div>
      {hint ? <p className="relative text-xs text-muted-foreground">{hint}</p> : null}
    </CardContent>
  );

  return (
    <Card
      className={cn(
        "relative transition-all duration-200",
        href &&
          "hover:-translate-y-0.5 hover:ring-primary/30 hover:shadow-sm motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      {href ? (
        <Link
          href={href}
          className="block rounded-2xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none"
        >
          {content}
        </Link>
      ) : (
        content
      )}
    </Card>
  );
}
