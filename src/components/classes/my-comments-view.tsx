"use client";

import { CheckCircle2, MessageSquare } from "lucide-react";

import { ClassCommentsDialog } from "@/components/classes/class-comments-dialog";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "@/components/console/query-state";
import { StudentPageHero } from "@/components/student/student-page-hero";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatDateTime } from "@/lib/format";
import { useMyComments } from "@/lib/query/classes";

/**
 * A student's own class feedback in one place.
 *
 * The class page keeps the per-class dialog, which is easy to miss after the
 * lesson: this page collects the finished classes still waiting for a note and
 * every note already written. Both lists come from one bounded request, and the
 * numbers in the hero are the server's real totals.
 */
export function MyCommentsView() {
  const { data, isPending, isError, refetch } = useMyComments();

  return (
    <div className="space-y-6">
      <StudentPageHero
        eyebrow="Student"
        title="My comments"
        description="Your feedback on the classes you sat. Notes go to the programme team only — never to your classmates, and never to the tutor who taught the session."
        icon={MessageSquare}
        stats={
          data
            ? [
                { label: "Notes written", value: String(data.counts.written) },
                { label: "Awaiting your note", value: String(data.counts.awaiting) },
              ]
            : undefined
        }
      />

      {isPending ? <LoadingBlock rows={3} label="Loading your comments" /> : null}
      {isError ? (
        <ErrorBlock message="We could not load your comments." onRetry={() => refetch()} />
      ) : null}

      {data && data.counts.written === 0 && data.awaiting.length === 0 ? (
        <EmptyBlock
          icon={MessageSquare}
          title="No feedback yet"
          description="Once a class you enrolled in has finished, you can tell the programme team what worked and what could be clearer."
        />
      ) : null}

      {data && data.awaiting.length > 0 ? (
        <section aria-labelledby="awaiting-comments" className="space-y-3">
          <div className="space-y-1">
            <h2
              id="awaiting-comments"
              className="flex items-center gap-2 font-heading text-lg font-semibold"
            >
              Awaiting your comment
              <Badge variant="secondary" className="tabular-nums">
                {data.counts.awaiting}
              </Badge>
            </h2>
            <p className="text-sm text-muted-foreground">
              Classes you attended that have finished, with no note from you yet.
            </p>
          </div>
          <ul className="divide-y divide-border rounded-lg border border-border">
            {data.awaiting.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <p className="truncate text-sm font-medium">{item.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {[item.subject, item.level, item.tutor].filter(Boolean).join(" · ")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Finished {formatDate(item.ends_at)}
                  </p>
                </div>
                <ClassCommentsDialog classItem={item} triggerLabel="Write feedback" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {data && data.awaiting.length === 0 && data.counts.written > 0 ? (
        <p className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
          <CheckCircle2 className="size-4 shrink-0 text-sr-green" aria-hidden />
          You have reviewed every class you sat so far.
        </p>
      ) : null}

      {data && data.comments.length > 0 ? (
        <section aria-labelledby="written-comments" className="space-y-3">
          <div className="space-y-1">
            <h2
              id="written-comments"
              className="flex items-center gap-2 font-heading text-lg font-semibold"
            >
              Your notes
              <Badge variant="secondary" className="tabular-nums">
                {data.counts.written}
              </Badge>
            </h2>
            <p className="text-sm text-muted-foreground">
              One note per class. Editing a hidden note brings it back.
            </p>
          </div>
          <ul className="space-y-3">
            {data.comments.map((comment) => (
              <li key={comment.id} className="rounded-lg border border-border p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-medium">{comment.online_class.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(comment.online_class.starts_at)} · updated{" "}
                      {formatDateTime(comment.updated_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={comment.status === "hidden" ? "destructive" : "secondary"}>
                      {comment.status_label}
                    </Badge>
                    <ClassCommentsDialog
                      classItem={{
                        id: comment.online_class.id,
                        title: comment.online_class.title,
                      }}
                      triggerLabel="Edit note"
                    />
                  </div>
                </div>
                <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm text-muted-foreground">
                  {comment.body}
                </p>
                {comment.status === "hidden" ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    A moderator hid this note after a review. Saving an edit brings it back.
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
