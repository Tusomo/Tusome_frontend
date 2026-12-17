import { CalendarClock, Clock } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DashboardAssessmentRow, DashboardClassRow } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";

type UpcomingKind = "class" | "assessment";

type UpcomingItem = {
  id: string;
  kind: UpcomingKind;
  title: string;
  subject: string;
  /** Second piece of context: the topic for a class, nothing for a paper. */
  detail: string;
  /** The moment that matters: class start, assessment deadline. */
  when: string;
  href: string;
  /** The room is open right now. */
  live: boolean;
};

type UpcomingActivitiesProps = {
  classes?: DashboardClassRow[];
  assessments?: DashboardAssessmentRow[];
  /** Where a live-class row should link (there is no per-class route yet). */
  classHref: string;
  /** Where an assessment row should link. */
  assessmentHref: (id: string) => string;
  /** Maximum rows after both sources are merged chronologically. */
  limit?: number;
  description?: string;
  emptyMessage?: string;
};

/**
 * Chronological merge of the two dashboard feeds.
 *
 * Classes and assessments share one timeline because "what happens next" is a
 * single question for a student or tutor; splitting them into tabs hides the
 * nearest deadline behind a click. A class whose room is open floats to the top
 * and carries a "Live now" badge, so a running lesson is never sorted out of
 * sight.
 */
export function UpcomingActivities({
  classes = [],
  assessments = [],
  classHref,
  assessmentHref,
  limit = 5,
  description = "Classes and deadlines, soonest first.",
  emptyMessage = "Nothing scheduled yet.",
}: UpcomingActivitiesProps) {
  const items: UpcomingItem[] = [
    ...classes.map((item) => ({
      id: item.id,
      kind: "class" as const,
      title: item.title,
      subject: item.subject,
      detail: item.topic,
      when: item.starts_at,
      href: classHref,
      live: item.is_live,
    })),
    ...assessments.map((item) => ({
      id: item.id,
      kind: "assessment" as const,
      title: item.title,
      subject: item.subject,
      detail: "",
      when: item.closes_at,
      href: assessmentHref(item.id),
      live: false,
    })),
  ]
    .sort((left, right) => {
      if (left.live !== right.live) return left.live ? -1 : 1;
      return Date.parse(left.when) - Date.parse(right.when);
    })
    .slice(0, limit);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarClock className="size-4 text-primary" aria-hidden />
          Upcoming activities
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        ) : (
          <ol className="space-y-3">
            {items.map((item) => (
              <li key={`${item.kind}-${item.id}`} className="flex gap-3">
                <span
                  className={
                    item.live
                      ? "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive"
                      : item.kind === "class"
                        ? "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
                        : "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-gold/25 text-brand-ink"
                  }
                  aria-hidden
                >
                  <Clock className="size-4" />
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={item.href}
                      className="line-clamp-2 text-sm font-medium leading-snug hover:underline"
                    >
                      {item.title}
                    </Link>
                    {item.live ? <Badge variant="destructive">Live now</Badge> : null}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {[item.subject, item.detail].filter(Boolean).join(" · ")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.kind === "class" ? "Live class" : "Closes"} · {formatDateTime(item.when)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}