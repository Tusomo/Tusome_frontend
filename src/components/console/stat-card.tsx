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

const TONES = {
  default: "bg-primary/10 text-primary",
  warning: "bg-brand-gold/25 text-brand-ink",
  success: "bg-sr-green/10 text-sr-green",
  muted: "bg-muted text-muted-foreground",
} as const;

/** A single honest metric; never render fabricated numbers. */
export function StatCard({
  label,
  value,
  hint,
  description,
  icon: Icon,
  tone = "default",
  href,
  className,
}: StatCardProps) {
  const content = (
    <CardContent className="space-y-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </p>
        {Icon ? (
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg",
              TONES[tone],
            )}
            aria-hidden
          >
            <Icon className="size-4" />
          </span>
        ) : null}
      </div>
      <div className="space-y-1">
        <p className="font-heading text-2xl leading-none font-bold tabular-nums">{value}</p>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        {description ? (
          <p className="text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
    </CardContent>
  );

  return (
    <Card
      className={cn(
        "gap-0 transition-all duration-200",
        href && "hover:bg-accent/40 hover:ring-primary/40 hover:shadow-sm",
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
