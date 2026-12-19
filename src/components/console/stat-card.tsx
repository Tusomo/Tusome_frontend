import type { LucideIcon } from "lucide-react";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: string | number;
  hint?: string;
  /** Optional supporting line shown under the hint. */
  description?: string;
  icon?: LucideIcon;
  tone?: "default" | "warning" | "success" | "muted";
  /** Turns the whole metric into a link to its detail page. */
  href?: string;
  className?: string;
};

/**
 * Honest single-metric card with standalone dark icon (no icon background fill)
 * and handwritten Neucha numeral display.
 */
export function StatCard({
  label,
  value,
  hint,
  description,
  icon: Icon,
  href,
  className,
}: StatCardProps) {
  const content = (
    <CardContent className="min-w-0 space-y-3 p-3.5 sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase sm:text-xs">
          {label}
        </p>
        {Icon ? (
          <Icon className="size-[18px] shrink-0 text-foreground" strokeWidth={1.75} aria-hidden />
        ) : null}
      </div>
      <div className="min-w-0 space-y-1">
        <p className="font-display text-3xl leading-none text-foreground tabular-nums">{value}</p>
        {hint ? <p className="text-xs break-words text-muted-foreground">{hint}</p> : null}
        {description ? (
          <p className="text-xs break-words text-muted-foreground">{description}</p>
        ) : null}
      </div>
    </CardContent>
  );

  return (
    <Card
      className={cn(
        "gap-0 rounded-xl border border-border bg-card py-0 ring-0 shadow-none transition-all duration-200",
        href && "hover:-translate-y-0.5 hover:border-[#15B54D]/60 hover:shadow-sm motion-reduce:hover:translate-y-0",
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
