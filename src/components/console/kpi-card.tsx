import { ArrowUpRight, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const ACCENT_BORDERS = {
  blue: "hover:border-[#15B54D]/60",
  gold: "hover:border-[#FFD926]",
  purple: "hover:border-[#15B54D]/60",
  green: "hover:border-[#15B54D]/60",
  orange: "hover:border-[#FFD926]",
  pink: "hover:border-[#15B54D]/60",
} as const;

export type KpiTone = keyof typeof ACCENT_BORDERS;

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
 * Clean W3Schools-style metric card: neutral card surface, independent dark
 * icon with zero background tile, and handwritten Neucha metric display.
 */
export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "green",
  href,
  className,
}: KpiCardProps) {
  const content = (
    <CardContent className="min-w-0 space-y-3 p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <Icon className="size-5 shrink-0 text-foreground" strokeWidth={1.75} aria-hidden />
        {href ? (
          <ArrowUpRight
            className="size-4 shrink-0 text-muted-foreground/60 transition-colors group-hover/card:text-[#15B54D]"
            strokeWidth={1.75}
            aria-hidden
          />
        ) : null}
      </div>
      <div className="min-w-0">
        <p className="font-display text-3xl leading-none tracking-tight text-foreground tabular-nums">
          {value}
        </p>
        <p className="mt-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase sm:text-xs">
          {label}
        </p>
      </div>
      {hint ? <p className="text-xs break-words text-muted-foreground">{hint}</p> : null}
    </CardContent>
  );

  return (
    <Card
      className={cn(
        "gap-0 rounded-xl border border-border bg-card py-0 ring-0 shadow-none transition-all duration-200",
        href && [
          "hover:-translate-y-0.5 hover:shadow-sm motion-reduce:hover:translate-y-0",
          ACCENT_BORDERS[tone],
        ],
        className,
      )}
    >
      {href ? (
        <Link
          href={href}
          className="block rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none"
        >
          {content}
        </Link>
      ) : (
        content
      )}
    </Card>
  );
}
